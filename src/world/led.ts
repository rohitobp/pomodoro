import font from "./led-font.json";

/** Letters made of dots, for the station sign. art/ui.ts takes them out of the pixel font. */
type Letter = { adv: number; x: number; y: number; w: number; h: number; on: number[] };
const letters = new Map<string, Letter>();
for (const [ch, [adv, x, y, w, h, packed]] of Object.entries(font) as [string, [number, number, number, number, number, string]][]) {
  const bytes = atob(packed);
  const on: number[] = [];
  for (let i = 0; i < w * h; i++) if ((bytes.charCodeAt(i >> 3) >> (i & 7)) & 1) on.push(i);
  letters.set(ch, { adv, x, y, w, h, on });
}

/** Height of a row of text and width of a space, in dots. */
export const ROW = 15;
const SPACE = 4;
export const width = (text: string, thick = 1) => [...text].reduce((n, ch) => n + (letters.get(ch)?.adv ?? SPACE) + thick - 1, 0);

/** `thick` makes the strokes this many dots wide. */
export function write(c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, thick = 1) {
  c.fillStyle = color;
  for (const ch of text) {
    const g = letters.get(ch);
    if (g && x + g.adv > 0 && x < c.canvas.width) for (const i of g.on) c.fillRect(x + g.x + (i % g.w), y + g.y + Math.floor(i / g.w), thick, 1);
    x += (g?.adv ?? SPACE) + thick - 1;
  }
}
