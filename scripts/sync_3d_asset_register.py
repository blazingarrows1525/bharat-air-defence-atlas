"""Regenerates the per-system 3D rows of docs/3D_ASSET_REGISTER.csv from data/seed/airframes.json
and the missile types' cited facts (Slice F12), so the viewer's "Model Provenance" panel describes
the exhibits actually drawn. Run after editing airframes.json: python scripts/sync_3d_asset_register.py
"""
import csv, io, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SEED = ROOT / "data" / "seed"
REGISTER = ROOT / "docs" / "3D_ASSET_REGISTER.csv"
KIND = {"nose_vane": "nose vanes", "canard": "canards", "wing": "wings", "fin": "fixed fins", "strake": "strakes", "tail": "tail fins", "booster_fin": "booster fins"}


def fact(m, key):
    f = next((x for x in m["facts"] if x["key"] == key and isinstance(x.get("value"), (int, float))), None)
    return f["value"] if f else None


def summary(m, air):
    a = air.get(m["missile_id"])
    length, dia = fact(m, "length_mm"), fact(m, "diameter_mm")
    size = (f"{length / 1000:.2f} m" if length else "length not documented") + (f" x {dia:.0f} mm" if dia else "")
    if not a:
        return f"{m['name']} ({size}): class-typical shape, no researched configuration"
    parts = (["separable booster"] if a.get("booster") else []) + [f"{s['count']} {KIND[s['kind']]}" for s in a["surfaces"]]
    if a.get("intakes"):
        parts.append(f"{a['intakes']['count']} intakes")
    basis = "cited configuration" if a["confidence"] == "documented" else "configuration read from photographs"
    return f"{m['name']} ({size}): {', '.join(parts)}; {basis}"


def main():
    air = {a["missile_id"]: a for a in json.loads((SEED / "airframes.json").read_text(encoding="utf-8"))["airframes"]}
    missiles = json.loads((SEED / "missiles.json").read_text(encoding="utf-8"))["missiles"]
    systems = {s["system_id"]: s for s in json.loads((SEED / "systems.json").read_text(encoding="utf-8"))["systems"]}
    by_sys = {}
    for m in missiles:
        by_sys.setdefault(m["system_id"], []).append(m)
    raw = list(csv.reader(REGISTER.open(encoding="utf-8", newline="")))
    hdr = raw[0]
    rows = []
    for r in raw[1:]:
        d = dict(zip(hdr, r))
        if d["asset_id"].endswith("_3d_01"):
            ms = by_sys.get(d["system_id"], [])
            researched = [m for m in ms if m["missile_id"] in air]
            refs = sorted({b["ref"] for m in researched for b in air[m["missile_id"]]["basis"]})
            generic = [m["name"] for m in ms if m["missile_id"] not in air]
            d.update({
                "asset_name": f"{systems[d['system_id']]['name']}: procedural exterior models ({len(ms)} missile type{'s' if len(ms) != 1 else ''})",
                "source_url": "internal://procedural/airframe-spec",
                "attribution_wording": "Procedural exterior models by Bharat Air Defence Atlas (CC BY 4.0), built from cited dimensions and researched configurations; non-engineering, non-operational.",
                "modelling_references": "data/seed/airframes.json" + ("; " + "; ".join(refs) if refs else ""),
                "documented_features": " | ".join(summary(m, air) for m in ms),
                "approximated_features": "Chords, spans and stage-joint positions that no source publishes are read from photographs; fin roll is assumed where flagged; nose, intake and nozzle contours are generic; paint often follows a display or museum round."
                + (f" Class-typical shape: {', '.join(generic)}." if generic else "")
                + " Internal seeker, warhead and propulsion geometry deliberately omitted.",
                "accuracy_label": "Researched exterior reconstruction (procedural, non-engineering)" if researched else "Class-typical exterior (no researched configuration)",
                "format": "Procedural three.js geometry generated at runtime from data/seed/airframes.json (glTF-exportable)",
                "poly_budget": "< 10,000 triangles per round",
            })
        rows.append(d)
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=hdr, lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    REGISTER.write_text(buf.getvalue(), encoding="utf-8", newline="")
    print(f"synced {sum(r['asset_id'].endswith('_3d_01') for r in rows)} system rows")


if __name__ == "__main__":
    main()
