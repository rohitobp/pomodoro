import { memo } from 'react';

// Ciudad de Tokio vista por el ventanal: estática (se pinta una sola vez),
// generada con semilla para que salga siempre igual. Dos variantes: noche y atardecer.
export const WIN = { x: 230, y: 70, w: 1140, h: 490 };
const VB = { viewBox: '0 0 1600 900', preserveAspectRatio: 'xMidYMid slice' };

const SIGN_TEXTS = ['居酒屋', 'カフェ', 'ラーメン', '薬局', 'カラオケ', 'ホテル', '本屋', '寿司', '占い', '焼肉', '漫画', '酒'];
const BOARD_TEXTS = ['東京', '未来', '夢', 'SALE', 'ラーメン', '24H', 'NEO', '新発売'];
const NEON = ['#ff6fae', '#6ff3ff', '#ffd36e', '#9dff8a', '#c49bff', '#ff8a5c'];

function makeCity() {
  let seed = 20261122;
  const R = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const rr = (a, b) => a + R() * (b - a);
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  const j = (v, k = 1.4) => (v + rr(-k, k)).toFixed(1);
  const x0 = WIN.x - 20, x1 = WIN.x + WIN.w + 20, base = WIN.y + WIN.h + 4;

  // edificio como polígono un poco torcido (trazo "a mano")
  const building = (x, w, h) => {
    const y = base - h, shape = R();
    let pts;
    if (shape < 0.45) pts = [[x, base], [x, y], [x + w, y], [x + w, base]];
    else if (shape < 0.65) { const a = w * rr(0.15, 0.3), s = rr(14, 34); pts = [[x, base], [x, y + s], [x + a, y + s], [x + a, y], [x + w - a, y], [x + w - a, y + s], [x + w, y + s], [x + w, base]]; }
    else if (shape < 0.82) { const d = rr(12, 40); pts = R() < 0.5 ? [[x, base], [x, y + d], [x + w, y], [x + w, base]] : [[x, base], [x, y], [x + w, y + d], [x + w, base]]; }
    else { const s = rr(30, 70); pts = [[x, base], [x, y], [x + w / 2 - 3, y], [x + w / 2, y - s], [x + w / 2 + 3, y], [x + w, y], [x + w, base]]; }
    return { pts: pts.map(([px, py]) => `${j(px)},${j(py)}`).join(' '), x, y, w, h };
  };

  const layer = (wMin, wMax, hMin, hMax, gapMin, gapMax) => {
    const out = [];
    for (let x = x0; x < x1;) {
      const w = rr(wMin, wMax), h = rr(hMin, hMax);
      out.push(building(x, w, h));
      x += w + rr(gapMin, gapMax);
    }
    return out;
  };

  const far = layer(30, 70, 170, 360, -10, 2);
  const mid = layer(45, 95, 120, 280, -8, 4);
  const near = layer(60, 130, 80, 230, -6, 8);

  const windows = (list, step, size, prob) => {
    const out = [];
    for (const b of list) {
      for (let wy = b.y + 10; wy < base - 10; wy += step[1])
        for (let wx = b.x + 6; wx < b.x + b.w - size[0] - 4; wx += step[0])
          if (R() < prob) out.push({ x: wx, y: wy, warm: R() < 0.8 });
    }
    return out;
  };
  const farWin = windows(far, [10, 14], [3, 5], 0.13);
  const midWin = windows(mid, [11, 15], [4, 7], 0.22);
  const nearWin = windows(near, [13, 17], [6, 9], 0.36);

  // cosas en las azoteas
  const roof = [];
  for (const b of [...mid, ...near]) {
    const r = R();
    if (r < 0.18) roof.push({ type: 'tank', x: b.x + rr(6, Math.max(8, b.w - 30)), y: b.y });
    else if (r < 0.34) roof.push({ type: 'antenna', x: b.x + rr(8, b.w - 8), y: b.y, h: rr(20, 50) });
    else if (r < 0.44 && b.w > 70) roof.push({ type: 'board', x: b.x + rr(4, b.w - 80), y: b.y, w: rr(66, Math.min(110, b.w)), text: pick(BOARD_TEXTS), color: pick(NEON) });
  }

  // carteles verticales de neón en las fachadas cercanas
  const signs = [];
  const used = [];
  for (let i = 0; i < 40 && signs.length < 11; i++) {
    const b = [...mid, ...near][Math.floor(R() * (mid.length + near.length))];
    if (b.y > 440) continue;
    const x = b.x + rr(10, Math.max(12, b.w - 26));
    if (used.some((u) => Math.abs(u - x) < 60)) continue;
    used.push(x);
    const text = pick(SIGN_TEXTS);
    signs.push({ x, y: Math.min(b.y + rr(14, 60), 540 - [...text].length * 24 - 20), text, color: pick(NEON), dim: R() < 0.25 });
  }

  const stars = Array.from({ length: 90 }, () => ({ cx: rr(x0, x1), cy: rr(WIN.y + 8, 320), r: rr(0.5, 1.7), o: rr(0.25, 1) }));
  const strokes = Array.from({ length: 16 }, () => ({
    x: rr(x0 - 80, x1 - 100), y: rr(WIN.y + 10, 360), len: rr(120, 380), bend: rr(-30, 30), w: rr(10, 34), c: Math.floor(R() * 4), o: rr(0.08, 0.2),
  }));
  const bokeh = Array.from({ length: 46 }, () => ({ cx: rr(x0, x1), cy: rr(380, base - 6), r: rr(3, 15), c: pick(NEON), o: rr(0.06, 0.22) }));
  // pájaros sobre los cables (solo al atardecer)
  const birds = Array.from({ length: 6 }, () => rr(0.15, 0.85));
  return { far, mid, near, farWin, midWin, nearWin, roof, signs, stars, strokes, bokeh, birds, base };
}
let CITY = null;

const PAL = {
  night: {
    far: '#2b2554', mid: '#1d173f', near: '#110c24', ink: '#06040d', win: '#ffd98c', winCool: '#9fd8ff', winOp: 0.85,
    tower: '#ff6a4d', cloud: 'rgba(150,130,210,.13)', neon: 1, wire: '#05030a',
    brush: ['#6a3fa0', '#c04f9a', '#3a6fc0', '#ff7ab6'], train: '#a6acc4', trainWin: '#fff1b0',
  },
  day: {
    far: '#c690b8', mid: '#9a6694', near: '#573866', ink: '#2c1a38', win: '#ffeec0', winCool: '#ffffff', winOp: 0.4,
    tower: '#d9604c', cloud: 'rgba(255,240,245,.55)', neon: 0.45, wire: '#2c1a38',
    brush: ['#ffd1a8', '#ff9ec4', '#b9a3ff', '#fff0c0'], train: '#eef0f6', trainWin: '#ffe2c4',
  },
};

// punto de una curva cuadrática (para posar pájaros en los cables)
const quad = (t, a, c, b) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * b;
const WIRES = [
  { a: [1330, 182], c: [800, 300], b: [200, 210] },
  { a: [1330, 196], c: [780, 320], b: [200, 236] },
  { a: [1330, 210], c: [820, 335], b: [200, 262] },
  { a: [1330, 182], c: [1450, 230], b: [1600, 200] },
  { a: [200, 120], c: [700, 170], b: [1100, 90] },
];

export default memo(function City({ variant }) {
  CITY ||= makeCity();
  const c = CITY, p = PAL[variant], night = variant === 'night', id = (s) => `${s}-${variant}`;
  return (
    <svg className="layer" {...VB}>
      <defs>
        <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
          {night ? (
            <><stop offset="0" stopColor="#070619" /><stop offset=".45" stopColor="#221a55" /><stop offset=".78" stopColor="#5a2f78" /><stop offset="1" stopColor="#a04a7e" /></>
          ) : (
            <><stop offset="0" stopColor="#5d72d0" /><stop offset=".4" stopColor="#e597c6" /><stop offset=".75" stopColor="#ffbd94" /><stop offset="1" stopColor="#ffe0a0" /></>
          )}
        </linearGradient>
        <radialGradient id={id('orb')}>
          <stop offset="0" stopColor={night ? '#fff3d1' : '#fff3c4'} stopOpacity={night ? 0.5 : 0.9} />
          <stop offset="1" stopColor={night ? '#fff3d1' : '#ffb08a'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('beam')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#cfe0ff" stopOpacity=".22" /><stop offset="1" stopColor="#cfe0ff" stopOpacity="0" />
        </linearGradient>
        <filter id={id('glow')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id={id('soft')} x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
        <clipPath id={id('win')}><rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} /></clipPath>
      </defs>

      <g clipPath={`url(#${id('win')})`}>
        <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h} fill={`url(#${id('sky')})`} />

        {/* pinceladas en el cielo */}
        <g filter={`url(#${id('soft')})`} fill="none" strokeLinecap="round">
          {c.strokes.map((s, i) => (
            <path key={i} d={`M${s.x} ${s.y} q${s.len / 2} ${s.bend} ${s.len} ${s.bend / 3}`} stroke={p.brush[s.c]} strokeWidth={s.w} opacity={s.o * (night ? 1 : 1.6)} />
          ))}
        </g>

        {night && c.stars.map((s, i) => <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill="#fff" opacity={s.o} />)}
        {night ? (
          <g>
            <circle cx="1060" cy="160" r="95" fill={`url(#${id('orb')})`} />
            <circle cx="1060" cy="160" r="52" fill="none" stroke="#fff3d1" strokeOpacity=".18" strokeWidth="2" />
            <circle cx="1060" cy="160" r="72" fill="none" stroke="#c49bff" strokeOpacity=".12" strokeWidth="6" />
            <circle cx="1060" cy="160" r="30" fill="#fff3d1" />
            <circle cx="1050" cy="152" r="6" fill="#ece0bd" /><circle cx="1070" cy="170" r="4" fill="#ece0bd" /><circle cx="1063" cy="147" r="2.5" fill="#ece0bd" />
          </g>
        ) : (
          <g>
            <circle cx="760" cy="440" r="210" fill={`url(#${id('orb')})`} />
            <circle cx="760" cy="440" r="56" fill="#fff1c6" />
            {[0, 1, 2, 3].map((i) => <rect key={i} x="690" y={430 + i * 14} width="140" height="4" fill="#ffd9a8" opacity=".6" />)}
          </g>
        )}
        <g fill={p.cloud}>
          <ellipse cx="420" cy="190" rx="100" ry="16" /><ellipse cx="470" cy="180" rx="60" ry="13" />
          <ellipse cx="880" cy="250" rx="130" ry="14" /><ellipse cx="830" cy="240" rx="60" ry="11" />
          <ellipse cx="1250" cy="150" rx="80" ry="10" />
        </g>

        {/* focos que barren el cielo (noche) */}
        {night && (
          <g>
            <polygon points="420,560 395,560 300,70 380,70" fill={`url(#${id('beam')})`} />
            <polygon points="1240,560 1215,560 1290,70 1370,70" fill={`url(#${id('beam')})`} />
          </g>
        )}

        {/* grúa de obra */}
        <g stroke={p.ink} strokeWidth="3" fill="none" opacity=".9">
          <path d="M1130 560 L1130 230 M1142 560 L1142 230 M1130 260 L1142 280 L1130 300 L1142 320 L1130 340 L1142 360 L1130 380 L1142 400" />
          <path d="M1050 232 L1300 232 M1136 232 L1136 205 L1050 232 M1136 205 L1300 232" />
          <line x1="1270" y1="232" x2="1270" y2="300" strokeWidth="1.5" />
          <rect x="1262" y="300" width="16" height="10" fill={p.ink} />
          <rect x="1060" y="232" width="24" height="14" fill={p.ink} />
        </g>
        <circle cx="1136" cy="203" r="3.5" fill="#ff3b3b" />

        {/* edificios lejanos */}
        {c.far.map((b, i) => <polygon key={i} points={b.pts} fill={p.far} />)}
        <g fill={p.win} opacity={p.winOp * 0.5}>{c.farWin.map((w, i) => <rect key={i} x={w.x} y={w.y} width="3" height="5" />)}</g>

        {/* torre */}
        <g stroke={p.tower} fill={p.tower} filter={`url(#${id('glow')})`}>
          <path d="M640 200 L620 330 L598 450 L578 562 M640 200 L660 330 L682 450 L702 562" strokeWidth="5" fill="none" />
          <path d="M626 300 L654 300 M617 360 L663 360 M607 420 L673 420 M596 482 L684 482 M626 300 L663 360 M654 300 L617 360 M617 360 L673 420 M663 360 L607 420 M607 420 L684 482 M673 420 L596 482" strokeWidth="2" fill="none" />
          <rect x="617" y="326" width="46" height="10" rx="2" stroke="none" />
          <rect x="604" y="402" width="72" height="12" rx="2" stroke="none" />
          <line x1="640" y1="160" x2="640" y2="200" strokeWidth="3" />
          <circle cx="640" cy="158" r="4.5" fill="#ff3b3b" stroke="none" />
        </g>

        {/* edificios medios */}
        {c.mid.map((b, i) => <polygon key={i} points={b.pts} fill={p.mid} stroke={p.ink} strokeWidth="1" strokeOpacity=".5" />)}
        <g opacity={p.winOp * 0.75}>{c.midWin.map((w, i) => <rect key={i} x={w.x} y={w.y} width="4" height="7" fill={w.warm ? p.win : p.winCool} />)}</g>

        {/* tren elevado */}
        <g>
          <rect x={WIN.x - 20} y="486" width={WIN.w + 40} height="9" fill={p.ink} />
          {Array.from({ length: 11 }, (_, i) => <rect key={i} x={WIN.x + 20 + i * 112} y="495" width="10" height="70" fill={p.ink} />)}
          <g>
            {[0, 1, 2, 3].map((k) => (
              <g key={k}>
                <rect x={720 + k * 92} y="463" width="88" height="23" rx="6" fill={p.train} />
                <rect x={720 + k * 92} y="478" width="88" height="3" fill="#2b8f5a" />
                {[0, 1, 2, 3, 4].map((w) => <rect key={w} x={727 + k * 92 + w * 16} y="467" width="10" height="8" rx="1.5" fill={p.trainWin} opacity={night ? 0.95 : 0.7} />)}
              </g>
            ))}
            <path d="M1088 463 h10 q12 0 14 12 l2 11 h-26 Z" fill={p.train} />
            {night && <ellipse cx="1112" cy="480" rx="30" ry="6" fill="#fff6c8" opacity=".25" />}
          </g>
        </g>

        {/* edificios cercanos */}
        {c.near.map((b, i) => <polygon key={i} points={b.pts} fill={p.near} stroke={p.ink} strokeWidth="1.6" />)}
        <g opacity={p.winOp}>{c.nearWin.map((w, i) => <rect key={i} x={w.x} y={w.y} width="6" height="9" fill={w.warm ? p.win : p.winCool} />)}</g>

        {/* azoteas: depósitos, antenas y vallas */}
        {c.roof.map((r, i) => {
          if (r.type === 'tank') return (
            <g key={i} fill={p.ink}>
              <rect x={r.x} y={r.y - 22} width="22" height="18" /><ellipse cx={r.x + 11} cy={r.y - 22} rx="11" ry="4" />
              <rect x={r.x + 2} y={r.y - 5} width="2" height="6" /><rect x={r.x + 18} y={r.y - 5} width="2" height="6" />
            </g>
          );
          if (r.type === 'antenna') return (
            <g key={i}>
              <line x1={r.x} y1={r.y} x2={r.x} y2={r.y - r.h} stroke={p.ink} strokeWidth="2" />
              <line x1={r.x - 6} y1={r.y - r.h * 0.6} x2={r.x + 6} y2={r.y - r.h * 0.6} stroke={p.ink} strokeWidth="1.5" />
              <circle cx={r.x} cy={r.y - r.h} r="2.5" fill="#ff3b3b" />
            </g>
          );
          return (
            <g key={i} opacity={night ? 1 : 0.8}>
              <rect x={r.x + 8} y={r.y - 10} width="3" height="10" fill={p.ink} /><rect x={r.x + r.w - 11} y={r.y - 10} width="3" height="10" fill={p.ink} />
              <rect x={r.x} y={r.y - 42} width={r.w} height="32" rx="2" fill="#140a22" stroke={r.color} strokeWidth="2" />
              <text x={r.x + r.w / 2} y={r.y - 20} textAnchor="middle" fontSize="16" fontWeight="900" fill={r.color}>{r.text}</text>
            </g>
          );
        })}

        {/* carteles de neón */}
        <g opacity={p.neon} filter={`url(#${id('glow')})`} fontWeight="900" fontSize="19" textAnchor="middle">
          {c.signs.map((s, i) => {
            const chars = [...s.text];
            const h = chars.length * 24 + 10;
            return (
              <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`} color={s.color} opacity={s.dim ? 0.55 : 1}>
                <rect x="-15" y="0" width="30" height={h} rx="4" fill="#140a22" stroke="currentColor" strokeWidth="2.2" />
                {chars.map((ch, k) => <text key={k} x="0" y={26 + k * 24} fill="currentColor">{ch === 'ー' ? '｜' : ch}</text>)}
              </g>
            );
          })}
        </g>

        {/* destellos de luz (bokeh) */}
        {c.bokeh.map((b, i) => <circle key={i} cx={b.cx} cy={b.cy} r={b.r} fill={b.c} opacity={b.o * (night ? 1 : 0.6)} />)}

        {/* poste y cables eléctricos */}
        <g stroke={p.wire} fill="none">
          <rect x="1322" y="150" width="14" height="420" fill={p.wire} stroke="none" />
          <line x1="1296" y1="182" x2="1362" y2="182" strokeWidth="5" />
          <line x1="1300" y1="210" x2="1358" y2="210" strokeWidth="4" />
          <rect x="1338" y="226" width="22" height="30" rx="4" fill={p.wire} stroke="none" />
          {WIRES.map((w, i) => <path key={i} d={`M${w.a[0]} ${w.a[1]} Q${w.c[0]} ${w.c[1]} ${w.b[0]} ${w.b[1]}`} strokeWidth="1.8" />)}
        </g>
        {!night && c.birds.map((t, i) => {
          const w = WIRES[i % 3];
          const bx = quad(t, w.a[0], w.c[0], w.b[0]), by = quad(t, w.a[1], w.c[1], w.b[1]);
          return <path key={i} d={`M${bx - 6} ${by - 2} q6 -9 12 0 l-2 2 l-8 0 z M${bx + 3} ${by - 7} l3 -3`} fill={p.wire} stroke={p.wire} strokeWidth="1" />;
        })}
      </g>
    </svg>
  );
});
