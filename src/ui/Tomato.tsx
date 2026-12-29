import { trace } from "./icons";

const ART = ".......g........|.......gG.......|...gg..gg..gg...|....gggGggggG...|..rrrgGgggGrrr..|.rrhhrgrrgGrrrr.|.rhhrrrrrrrrrrr.|rrhrrrrrrrrrrrdr|rrrrrrrrrrrrrrdd|rrrrrrrrrrrrrrdd|rrrrrrrrrrrrrddd|rrrrrrrrrrrrrddd|.rrrrrrrrrrrddd.|.ddrrrrrrrddddd.|..dddddddddddd..|....dddddddd....";
const COLORS = { r: "#e2432f", h: "#ffb09a", d: "#a82a24", g: "#5fae4a", G: "#38783a" } as const;

/** A pomodoro is a tomato, after all. The mark of the site is Logo, which has this one on top. */
export function Tomato({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {Object.entries(COLORS).map(([ch, color]) => (
        <path key={ch} d={trace(ART, ch).d} fill={color} />
      ))}
    </svg>
  );
}
