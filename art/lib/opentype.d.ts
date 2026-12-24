declare module "opentype.js" {
  export type Command = { type: "M" | "L" | "Q" | "C" | "Z"; x: number; y: number; x1: number; y1: number; x2: number; y2: number };
  export type RenderOptions = { variation?: Record<string, number> };
  export type Font = {
    getPath(text: string, x: number, y: number, size: number, o?: RenderOptions): { commands: Command[] };
    getAdvanceWidth(text: string, size: number, o?: RenderOptions): number;
  };
  const api: { parse(b: ArrayBuffer): Font };
  export default api;
}
