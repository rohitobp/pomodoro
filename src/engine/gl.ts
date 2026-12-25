/** Hands a program to the graphics driver without waiting for it to be built. */
export function program(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const p = gl.createProgram()!;
  for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(p);
  return p;
}

/**
 * Resolves when the driver has built the programs, or rejects if one is wrong.
 * Asking for the result too early stops the page until the driver is done (a third of a second on
 * some computers), so where the browser can tell, this only asks whether it is finished.
 */
export async function built(gl: WebGL2RenderingContext, programs: WebGLProgram[]) {
  const ext = gl.getExtension("KHR_parallel_shader_compile");
  while (ext && !programs.every((p) => gl.isContextLost() || gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR))) await new Promise((next) => setTimeout(next, 10));
  for (const p of programs) {
    if (gl.isContextLost() || gl.getProgramParameter(p, gl.LINK_STATUS)) continue;
    const notes = (gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).filter(Boolean);
    throw new Error(notes.join("\n") || gl.getProgramInfoLog(p) || "shader");
  }
}

let plain: Promise<boolean> | undefined;
/** Whether the browser can prepare a picture away from the page and leave its colours as they are in the file. */
function canPrepare() {
  return (plain ??= (async () => {
    if (typeof createImageBitmap !== "function") return false;
    const asked = new Set<string>();
    const options = { get premultiplyAlpha() { asked.add("alpha"); return "none" as const; }, get colorSpaceConversion() { asked.add("colour"); return "none" as const; } };
    try {
      (await createImageBitmap(new ImageData(1, 1), options)).close();
    } catch {
      return false;
    }
    // a browser that does not know an option never looks at it
    return asked.size === 2;
  })());
}

/** Downloads a picture and opens it off the main thread where possible, ready to become a texture. */
export async function picture(url: string): Promise<ImageBitmap | HTMLImageElement> {
  if (await canPrepare()) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return createImageBitmap(await res.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  }
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

/** Gives back the memory of a picture that is already a texture, or that nobody needs any more. */
export const release = (image: TexImageSource) => {
  if (typeof ImageBitmap === "function" && image instanceof ImageBitmap) image.close();
};
