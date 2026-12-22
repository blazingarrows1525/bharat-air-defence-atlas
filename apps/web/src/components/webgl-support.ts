/**
 * What this browser can do with 3D, asked once per page:
 * "none" has no WebGL, "software" draws it on the processor (no graphics card, a virtual machine,
 * or blocked drivers), "gpu" draws it on a graphics card.
 */
export type WebglSupport = "none" | "software" | "gpu";

/** SwiftShader, llvmpipe and Microsoft Basic Render all draw on the processor. */
export function isSoftwareRendererName(name: string): boolean {
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
}

export function isSoftwareContext(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return isSoftwareRendererName(String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  } catch {
    return false;
  }
}

let cache: WebglSupport | null = null;
export function webglSupport(): WebglSupport {
  if (cache !== null) return cache;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    cache = !gl ? "none" : isSoftwareContext(gl) ? "software" : "gpu";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    cache = "none";
  }
  return cache;
}

/** For 3D the reader asked for: a slow scene is better than none. */
export const webglAvailable = (): boolean => webglSupport() !== "none";

/**
 * For 3D that runs on its own. Drawn on the processor, the home page's opening scene ran at
 * 2 frames a second and held up every click, so those pages show their still version instead.
 */
export const webglAccelerated = (): boolean => webglSupport() === "gpu";
