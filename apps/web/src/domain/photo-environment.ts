/**
 * Simulator photographic environment (realism pass 3): which CC0 sky (HDRI) and scanned ground
 * texture each time of day and biome uses, and where the files are served from. All files come
 * from Poly Haven (polyhaven.com) under CC0 1.0; they are representative skies and surfaces, not
 * photographs of any launch site. Standard quality loads 2K files, Cinematic 4K; the 8K skies are
 * kept outside the deployed site (too large for visitors to download).
 */

export type PhotoTimeOfDay = "dawn" | "day" | "dusk" | "night";
export type PhotoBiome = "proving_ground" | "coastal_range" | "scrubland" | "highland";
export type PhotoResolution = "2k" | "4k";

export const PHOTO_SKY: Record<PhotoTimeOfDay, { id: string; name: string }> = {
  dawn: { id: "qwantani_dawn_puresky", name: "Qwantani Dawn (Pure Sky)" },
  day: { id: "kloofendal_43d_clear_puresky", name: "Kloofendal 43d Clear (Pure Sky)" },
  dusk: { id: "qwantani_dusk_2_puresky", name: "Qwantani Dusk 2 (Pure Sky)" },
  night: { id: "qwantani_night_puresky", name: "Qwantani Night (Pure Sky)" },
};

/**
 * `mean` (P2-18) is each scan's average colour (sRGB), read from the shipped 2K colour map at the
 * same 32 x 32 size the simulator measures it. Until the scans have downloaded, the procedural
 * ground is tinted with it so the stand-in already has the photograph's colour.
 */
export const PHOTO_GROUND: Record<PhotoBiome, { id: string; name: string; tileM: number; mean: string }> = {
  proving_ground: { id: "dry_ground_01", name: "Dry Ground 01", tileM: 4, mean: "#847969" },
  coastal_range: { id: "coast_sand_01", name: "Coast Sand 01", tileM: 4, mean: "#82725b" },
  scrubland: { id: "grass_ground", name: "Grass Ground", tileM: 4, mean: "#6e603e" },
  highland: { id: "rocky_terrain_02", name: "Rocky Terrain 02", tileM: 6, mean: "#504e1c" },
};

export const PHOTO_SOURCE = { publisher: "Poly Haven", licence: "CC0 1.0", url: "https://polyhaven.com" } as const;

/**
 * P2-0: which resolution to load. 4K only for Cinematic on a large canvas; a phone-sized canvas
 * (under 1024 CSS px wide) always gets 2K, since 4K adds ~18 MB and no visible detail there.
 */
export const PHOTO_4K_MIN_CANVAS_PX = 1024;

export function photoResolutionFor(quality: "ultra" | "cinematic" | "standard", canvasCssWidth: number): PhotoResolution {
  // P2-7: Ultra (desktop only) always loads 4K.
  if (quality === "ultra") return "4k";
  return quality === "cinematic" && canvasCssWidth >= PHOTO_4K_MIN_CANVAS_PX ? "4k" : "2k";
}

/**
 * P2-15: the order in which to fetch a photograph set. A 4K sky and ground weigh about 50 MB, so
 * the 2K set (about 13 MB) is fetched and shown first and the 4K set replaces it when it arrives;
 * the procedural stand-in is on screen for the 2K download only.
 */
export function photoLoadLadder(res: PhotoResolution): readonly PhotoResolution[] {
  return res === "4k" ? ["2k", "4k"] : [res];
}

export function isPhotoBiome(env: string): env is PhotoBiome {
  return env in PHOTO_GROUND;
}

export function skyUrl(t: PhotoTimeOfDay, res: PhotoResolution): string {
  const id = PHOTO_SKY[t].id;
  return `/simulator/hdri/${res}/${id}_${res}.hdr`;
}

export function groundUrls(biome: PhotoBiome, res: PhotoResolution): { diff: string; nor: string; rough: string } {
  const id = PHOTO_GROUND[biome].id;
  const base = `/simulator/ground/${res}/${id}/${id}`;
  return { diff: `${base}_diff_${res}.jpg`, nor: `${base}_nor_gl_${res}.jpg`, rough: `${base}_rough_${res}.jpg` };
}

/**
 * Direction of the brightest region of an equirectangular HDR image (the sun or moon), as an
 * elevation and azimuth in degrees. Image row 0 is the top (zenith); column 0 is azimuth -180°.
 * Averages the brightest 0.05% of pixels so a single hot pixel cannot mislead it.
 */
export function brightestDirection(data: ArrayLike<number>, width: number, height: number, channels = 4): { elevationDeg: number; azimuthDeg: number; peak: number } {
  const n = width * height;
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const k = i * channels;
    lum[i] = 0.2126 * data[k]! + 0.7152 * data[k + 1]! + 0.0722 * data[k + 2]!;
  }
  const sorted = Array.from(lum).sort((a, b) => b - a);
  const cut = sorted[Math.max(0, Math.floor(n * 0.0005))]!;
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (let i = 0; i < n; i++) {
    if (lum[i]! < cut) continue;
    const x = i % width;
    const y = Math.floor(i / width);
    const el = Math.PI / 2 - ((y + 0.5) / height) * Math.PI;
    const az = ((x + 0.5) / width) * 2 * Math.PI - Math.PI;
    const w = lum[i]!;
    sx += w * Math.cos(el) * Math.cos(az);
    sy += w * Math.sin(el);
    sz += w * Math.cos(el) * Math.sin(az);
  }
  const len = Math.hypot(sx, sy, sz) || 1;
  return { elevationDeg: (Math.asin(sy / len) * 180) / Math.PI, azimuthDeg: (Math.atan2(sz / len, sx / len) * 180) / Math.PI, peak: sorted[0]! };
}

/** Mean luminance of the upper hemisphere and of the band just above the horizon. */
export function skyLuminance(data: ArrayLike<number>, width: number, height: number, channels = 4): { upper: number; horizon: [number, number, number] } {
  let sum = 0;
  let count = 0;
  const hz: [number, number, number] = [0, 0, 0];
  let hc = 0;
  const rowH0 = Math.floor(height * 0.44);
  const rowH1 = Math.floor(height * 0.49);
  for (let y = 0; y < height / 2; y++) {
    const w = Math.cos(Math.PI / 2 - ((y + 0.5) / height) * Math.PI);
    for (let x = 0; x < width; x += 4) {
      const k = (y * width + x) * channels;
      const l = 0.2126 * data[k]! + 0.7152 * data[k + 1]! + 0.0722 * data[k + 2]!;
      // Leave out the sun disc itself so it does not dominate the average.
      sum += Math.min(l, 50) * w;
      count += w;
      if (y >= rowH0 && y <= rowH1) {
        hz[0] += data[k]!;
        hz[1] += data[k + 1]!;
        hz[2] += data[k + 2]!;
        hc++;
      }
    }
  }
  return { upper: sum / Math.max(1e-6, count), horizon: [hz[0] / Math.max(1, hc), hz[1] / Math.max(1, hc), hz[2] / Math.max(1, hc)] };
}
