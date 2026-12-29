import { trace } from "./icons";

/** 32 rows, for the page and for large icons. */
const LARGE = [
  "...............gG...............",
  "............gg.gg.gg............",
  ".............gggGgG.............",
  "...........rrrgGgGrrr...........",
  "..........rrhhrgrGrrrr..........",
  "..........rhhrrrrrrrrr..........",
  "..........rrrrrrrrrrdr..........",
  "..........rrrrrrrrrrdd..........",
  "..........rrrrrrrrrddd..........",
  "...........rrrrrrrrdd...........",
  "...........ddrrrrdddd...........",
  ".....mmmmmmmmmwwwwwwwwwwwww.....",
  ".....mmmwwwwwwwwwwwwwwwwvvv.....",
  ".....vMMMMMMMoooooooOOOOOOu.....",
  "......wv.Lkkkkkkkkkkkkl.wv......",
  "......wv.Lkskkkkkkkkksl.wv......",
  "......wv.Lhhhrrrrrrrddl.wv......",
  "......wv..Lhhrrrrrrddl..wv......",
  "......wv...Lhhrrrrrdl...wv......",
  "......wv....Lhhrrrdl....wv......",
  "......wv.....Lrrrrl.....wv......",
  "......Mo......Lrrl......Mo......",
  "......wv.....Lkrrkl.....wv......",
  "......wv....Lkkrrkkl....wv......",
  "......wv...Lskrrrrkkl...wv......",
  "......wv..Lskhhrrrdkkl..wv......",
  "......wv.Lkhhrrrrrrddkl.wv......",
  "......wv.Lhhhrrrrrrrddl.wv......",
  "......wv.Lhhhrrrrrrrddl.wv......",
  ".....mMMMMMMMoooooooOOOOOOw.....",
  ".....mmmwwwwwwwwwwwwwwwwvvv.....",
  ".....vvvvvvvvvvvvvvvvvvvuuu.....",
].join("|");
/** 16 rows, for the tab of the browser. */
const SMALL = [
  ".......gG.......",
  ".....ggGggg.....",
  "....rhrGrrrr....",
  "....hrrrrrrd....",
  "....rrrrrrdd....",
  ".....rrrddd.....",
  "..mwwwwwwwwwvv..",
  "...wLkkkkkkLv...",
  "...w.LrrrrL.v...",
  "...w..LrrL..v...",
  "...w..LrrL..v...",
  "...w.LkrrkL.v...",
  "...wLkhrrdkLv...",
  "...wLhrrrrdLv...",
  "..mwwwwwwwwwvv..",
  "..wvvvvvvvvvvv..",
].join("|");
const COLORS = {
  r: "#e2432f", h: "#ffb09a", d: "#a82a24", g: "#5fae4a", G: "#38783a", // tomato and sand
  m: "#f2bf80", w: "#c98a4e", v: "#96583a", u: "#6b3a26", M: "#fff0b0", o: "#dca548", O: "#8a5a26", // wood and brass
  L: "#a3c6ea", l: "#6f8dbb", k: "#2b2740", s: "#ffffff", // glass
} as const;

/** The mark of the site: an hourglass with a tomato on top, like the one that stands in every scene. */
export function Logo({ size = 32, small = false, className }: { size?: number; small?: boolean; className?: string }) {
  const art = small ? SMALL : LARGE;
  const n = small ? 16 : 32;
  return (
    <svg className={className} width={size} height={size} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {Object.entries(COLORS).map(([ch, color]) => art.includes(ch) && <path key={ch} d={trace(art, ch).d} fill={color} />)}
    </svg>
  );
}
