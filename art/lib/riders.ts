import { Cel } from "./cel";
import { type RGB, hex, mix, mul } from "./color";
import { text } from "./font";
import { hash2, rng } from "./noise";
import { type Pt, Px } from "./px";

/** Passengers seen from the opposite bench. (0, 0) is where the hips meet the seat. */
const SKIN = hex("#e8b491");
const mirror = (l: readonly Pt[]): Pt[] => l.map(([x, y]) => [-x, y]);

/** Shin, shoe and thigh of one leg, seen from the front. */
function leg(c: Cel, side: number, cloth: RGB, shoe: RGB, o: { knee?: number; foot?: number } = {}) {
  const kx = side * (o.knee ?? 14);
  const fx = side * (o.foot ?? 14);
  const shade = side < 0 ? 1 : 0.86;
  c.part((q) => q.round(Math.round(c.ox + fx - 8), c.oy + 76, 16, 11, 4, mul(shoe, shade)).rect(c.ox + fx - 8, c.oy + 85, 16, 3, mul(shoe, 0.55)).rect(c.ox + fx - 3, c.oy + 77, 6, 1, mul(shoe, 1.5)));
  c.poly([[kx - 11, 12], [kx + 11, 12], [fx + 7.5, 78], [fx - 7.5, 78]], (x, y) => {
    const u = (x - c.ox - kx) / 11;
    const crease = Math.abs(u + 0.1) < 0.09 || (y % 17 < 2 && u > 0.1);
    return mul(cloth, shade * (crease ? 0.8 : u > 0.45 ? 0.72 : u < -0.6 ? 0.9 : 1));
  });
  // the thigh comes straight at us, so the lap is short and the knee is round and close
  c.poly([[side * 3, -9], [kx + side * 12, -7], [kx + side * 13.5, 6], [kx - side * 12.5, 6]], (x) => mul(cloth, shade * (Math.abs(x - c.ox - kx) < 5 ? 1.3 : 1.12)));
  c.oval(kx, 6, 13.5, 13, (x, y) => mul(cloth, shade * (y < c.oy + 1 ? 1.26 : y < c.oy + 9 ? 1.06 : 0.84) * ((x + y) % 19 === 0 ? 0.92 : 1)), 0.8);
}

/** Asleep over a backpack, headphones on. `breath` is 0 or 1. */
export function sleeper(breath: number, nod = 0): Px {
  const c = new Cel(112, 218, 56, 122);
  const coat = hex("#c08a4c");
  const scarf = hex("#b93a3c");
  const hair = hex("#3a2530");
  const jeans = hex("#34406a");
  const pack = hex("#2f6d78");
  c.dy = -breath;
  // coat
  const cloth = (k: number) => (x: number, y: number) => mul(coat, k * (y < c.oy - 62 ? 1.16 : 1) * (hash2(x >> 1, y >> 1, 4) > 0.92 ? 0.95 : 1));
  c.poly([[-24, -60], [-15, -69], [15, -69], [24, -60], [27, -30], [30, 6], [-30, 6], [-27, -30]], cloth(0.92));
  c.poly([[-30, 6], [-27, -12], [-12, 0], [-10, 8], [-28, 12]], cloth(0.78)).poly([[30, 6], [27, -12], [12, 0], [10, 8], [28, 12]], cloth(0.7));
  c.oval(0, -69, 20, 9, cloth(0.7));
  // backpack held on the lap
  c.part((q) => q.round(c.ox - 20, c.oy - 46 - breath, 40, 46, 8, (x, y) => mul(pack, x < c.ox - 12 ? 1.18 : x > c.ox + 12 ? 0.74 : y < c.oy - 40 ? 1.25 : 1)));
  c.part((q) => q.round(c.ox - 14, c.oy - 22 - breath, 28, 21, 4, (x, y) => mul(pack, y < c.oy - 20 - breath ? 1.35 : x > c.ox + 8 ? 0.8 : 1.1)));
  c.stroke([[-13, -31], [13, -31]], mul(pack, 0.5)).stroke([[-11, -17], [11, -17]], mul(pack, 0.55));
  c.dot(9, -16, hex("#f2d27a"), 1, 4).dot(8, -12, hex("#f6e3a4"), 3, 3).dot(8, -13, hex("#f6e3a4")).dot(10, -13, hex("#f6e3a4"));
  // sleeves wrapped around it
  const arm = (s: number, k: number) => {
    const m = (l: readonly Pt[]) => (s < 0 ? l : mirror(l));
    c.poly(m([[-24, -61], [-16, -60], [-19, -36], [-23, -18], [-34, -22], [-32, -40]]), cloth(k));
    c.poly(m([[-34, -26], [-24, -30], [-2, -34], [2, -28], [-4, -23], [-26, -15], [-33, -18]]), cloth(k * 1.1));
    c.stroke(m([[-28, -40], [-25, -31]]), mul(coat, k * 0.7)).stroke(m([[-31, -30], [-25, -27]]), mul(coat, k * 0.7));
  };
  c.dy = 0;
  leg(c, 1, jeans, hex("#6b3f2a"), { knee: 15, foot: 10 });
  leg(c, -1, jeans, hex("#6b3f2a"), { knee: 15, foot: 12 });
  c.dy = -breath;
  arm(1, 0.84);
  arm(-1, 1);
  c.poly([[-3, -35], [5, -34], [6, -29], [3, -25], [-4, -26], [-6, -31]], mul(SKIN, 1.02)).dot(1, -32, mul(SKIN, 0.8), 4, 1).dot(1, -29, mul(SKIN, 0.8), 4, 1);

  // head leaning on the partition
  const a = -0.2 - nod * 0.05;
  c.turn(a, 0, -70);
  c.dy = -breath + nod;
  const strand = (l: readonly Pt[], k = 1) => c.poly(l, mul(hair, k), 0.7);
  strand([[-17, -104], [17, -104], [19, -84], [15, -70], [-15, -70], [-19, -84]], 0.75);
  c.poly([[-13.5, -103], [13.5, -103], [14.5, -90], [11, -79], [4, -74.5], [-4, -74.5], [-11, -79], [-14.5, -90]], (x, y) => (y > c.oy - 78 ? mul(SKIN, 0.86) : x > c.ox + 6 ? mul(SKIN, 0.9) : SKIN));
  // closed eyes, blush and a small mouth
  for (const s of [-1, 1]) {
    c.stroke([[s * 10, -87.5], [s * 7.5, -86], [s * 4.5, -87]], hex("#4a2a30"));
    c.dot(s * 8.5 - (s < 0 ? 1 : 0), -83, hex("#f08f78"), 3, 1);
    c.stroke([[s * 10.5, -94], [s * 5, -95]], mul(hair, 1.3));
  }
  c.dot(-1, -83, mul(SKIN, 0.78), 1, 1).stroke([[-2, -79], [1, -79]], hex("#a8544c"));
  // hair: fringe and side locks with a band of light
  strand([[-16, -106], [-8, -109], [-5, -98], [-9, -91], [-10, -97], [-14, -88]]);
  strand([[-9, -109], [4, -110], [3, -99], [-2, -91], [-3, -98], [-7, -93]], 1.12);
  strand([[2, -110], [13, -107], [12, -98], [8, -91], [7, -98], [3, -93]]);
  strand([[10, -108], [17, -104], [18, -90], [16, -78], [13, -84], [13, -95]], 0.9);
  strand([[-17, -104], [-12, -107], [-13, -94], [-13, -83], [-17, -77], [-19, -90]], 1.05);
  strand([[-17, -101], [-14, -110], [-6, -115.5], [4, -116], [13, -111.5], [18, -102], [10, -106], [-8, -107]], 1.05);
  for (let x = -12; x <= 12; x++) c.dot(x, -109 + (x / 12) ** 2 * 5 + (Math.abs(x) % 3 === 1 ? 1 : 0), hex("#a8626e"), 1, Math.abs(x) % 4 === 2 ? 3 : 2);
  // headphones
  c.part((q) => { for (const [d, k] of [[0, 1], [1.4, 0.78]] as const) q.path(c.pts([[-19 + d, -96], [-17 + d, -108 + d], [-9, -117 + d], [1, -119 + d], [11, -116.5 + d], [18 - d, -107 + d], [19.5 - d, -96]]), mul([240, 236, 246], k)); }, 1);
  for (const s of [-1, 1]) c.oval(s * 18.5, -92, 4, 7, s < 0 ? hex("#55d0c6") : hex("#3aa79f")).oval(s * 18.8, -93.5, 1.6, 3.4, hex("#a4f0e6"), 1);
  c.turn(0);
  c.dy = -breath;
  // scarf, thick enough to sink the chin into
  c.poly([[-17, -78], [-6, -73], [8, -73], [17, -76], [21, -68], [14, -59], [-13, -59], [-21, -68]], (x, y) => mul(scarf, y < c.oy - 71 ? 1.12 : y > c.oy - 64 ? 0.72 : 0.94));
  c.stroke([[-17, -70], [-3, -65], [12, -68]], mul(scarf, 0.62)).stroke([[-12, -76], [2, -70], [16, -72]], mul(scarf, 0.7));
  c.poly([[5, -62], [14, -62], [15, -44], [6, -45]], (x, y) => mul(scarf, (y - c.oy) % 7 === 0 ? 0.66 : 0.86));
  for (let k = 6; k < 15; k += 2) c.dot(k, -44, mul(scarf, 0.8), 1, 3);
  return c.p;
}

/** Someone behind an open newspaper. Only the hat, the hands and the trousers give them away. */
export function reader(flick: number): Px {
  const c = new Cel(120, 226, 60, 130);
  const suit = hex("#4a4f63");
  const wool = hex("#6a6472");
  const cloth = (k: number) => (x: number, y: number) => mul(wool, k * ((x + y) % 4 === 0 && hash2(x, y, 7) > 0.4 ? 0.9 : 1));
  c.poly([[-24, -62], [24, -62], [28, -28], [31, 4], [-31, 4], [-28, -28]], cloth(0.86));
  c.stroke([[0, -50], [1, 12]], mul(wool, 0.5)).dot(3, -28, hex("#d8c8a0"), 2, 2).dot(3, -14, hex("#d8c8a0"), 2, 2);
  for (const s of [-1, 1]) {
    const m = (l: readonly Pt[]) => (s < 0 ? l : mirror(l));
    c.poly(m([[-24, -60], [-17, -58], [-22, -36], [-30, -30], [-40, -42], [-47, -58], [-40, -62], [-34, -48]]), cloth(s < 0 ? 1 : 0.8));
  }
  leg(c, 1, suit, hex("#2a2028"), { knee: 16, foot: 14 });
  leg(c, -1, suit, hex("#2a2028"), { knee: 16, foot: 16 });
  // head: just the back of the hat brim above the page
  c.oval(0, -101, 14, 12, mul(SKIN, 0.8));
  const felt = hex("#5b4a44");
  c.poly([[-14, -110], [-12, -124], [-4, -127], [0, -124], [5, -127], [12, -124], [14, -110]], (x, y) => mul(felt, x > c.ox + 6 ? 0.78 : y < c.oy - 122 ? 1.25 : 1));
  c.poly([[-14, -113], [14, -113], [14.5, -108], [-14.5, -108]], hex("#2c2226"));
  c.poly([[-22, -108], [-14, -110], [14, -110], [22, -108], [23, -105], [-23, -105]], mul(felt, 1.1));
  // newspaper
  const paper = hex("#e9e1cc");
  const lift = flick ? 2 : 0;
  const L: Pt[] = [[-49, -107], [0, -102], [0, -46], [-48, -51]];
  const R: Pt[] = [[0, -102], [49, -107 + lift], [48 - lift, -51], [0, -46]];
  c.poly(L, paper).poly(R, mul(paper, 0.88), 0.8);
  const r = rng(5);
  const ink = mix(paper, hex("#3a3640"), 0.42);
  const row = (x: number, w: number, y0: number, y1: number, k: number) => {
    for (let y = y0; y < y1; y += 2) c.dot(x, y, mul(ink, k), Math.max(3, Math.round(w * (r.chance(0.2) ? r.range(0.4, 0.8) : 1))), 1);
  };
  // left page: a photograph of the cat and columns of print
  const photo = new Px(20, 17).rect(0, 0, 20, 17, hex("#8f8a8c"));
  photo.rect(0, 11, 20, 6, hex("#6d686c")).poly([[7, 15], [6, 9], [7, 4], [9, 6], [12, 6], [14, 4], [15, 9], [14, 15]], hex("#2b262c"));
  photo.rect(8, 8, 1, 1, hex("#d8d2c0")).rect(12, 8, 1, 1, hex("#d8d2c0"));
  c.p.blit(photo, c.ox - 26, c.oy - 98);
  c.dot(-45, -101, hex("#3a3640"), 16, 3).dot(-45, -97, ink, 14, 1);
  row(-45, 16, -94, -56, 1);
  row(-26, 9, -79, -53, 1);
  row(-15, 10, -79, -53, 1);
  c.dot(-4, -98, ink, 1, 44);
  // right page: the headline runs from top to bottom
  text(c.p, "s12", "猫が乗車", c.ox + 27, c.oy - 101, hex("#2a262e"), { vertical: true, gap: 0 });
  row(4, 8, -97, -52, 0.88);
  row(15, 9, -97, -72, 0.88);
  c.dot(15, -69, hex("#8a8488"), 9, 15).dot(17, -66, hex("#5d585e"), 5, 9);
  row(41, 5, -100, -76, 0.88);
  c.stroke([[0, -102], [0, -46]], mul(paper, 0.62)).stroke([[-1, -101], [-1, -47]], mul(paper, 1.06));
  // fingers around the edges
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) c.oval(s * (46 - (s > 0 ? lift / 2 : 0)), -71 + k * 4, 5, 2.3, mul(SKIN, (s < 0 ? 1 : 0.86) * (1 - k * 0.03)), 0.7);
  return c.p;
}

/** Guitar case leaning on the bench. */
export function guitarCase(): Px {
  const c = new Cel(64, 190, 32, 186);
  const skin = hex("#2b2734");
  const f = (x: number, y: number) => mul(skin, x < c.ox - 12 ? 1.5 : x > c.ox + 12 ? 0.75 : y % 40 < 1 ? 0.7 : 1.05);
  c.turn(0.045, 0, 0);
  c.poly([[-7, -184], [7, -184], [8, -160], [7, -112], [-7, -112], [-8, -160]], f);
  c.poly([[-9, -114], [9, -114], [17, -104], [19, -92], [15, -78], [14, -70], [20, -58], [25, -38], [22, -16], [12, -4], [-12, -4], [-22, -16], [-25, -38], [-20, -58], [-14, -70], [-15, -78], [-19, -92], [-17, -104]], f);
  c.stroke([[-15, -103], [-17, -92], [-13, -78], [-12, -70], [-18, -57], [-23, -38], [-20, -17], [-11, -6]], mul(skin, 1.9));
  for (const y of [-120, -88, -44, -14]) c.dot(-3, y, hex("#d2b36a"), 6, 3).dot(-3, y + 2, hex("#8a6a34"), 6, 1);
  // stickers from the road
  c.oval(-7, -50, 6, 6, hex("#e8c24a")).dot(-10, -52, hex("#2b2734"), 2, 2).dot(-6, -52, hex("#2b2734"), 2, 2).stroke([[-10, -48], [-7, -46], [-4, -48]], hex("#2b2734"));
  c.poly([[4, -36], [16, -34], [15, -25], [3, -27]], hex("#d8505a")).dot(6, -32, hex("#ffeedd"), 7, 1).dot(6, -30, hex("#ffeedd"), 5, 1);
  c.poly([[-12, -30], [-4, -31], [-3, -22], [-11, -21]], hex("#4aa6b8"));
  return c.p;
}
