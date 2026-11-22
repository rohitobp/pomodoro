import { useState } from 'react';
import { fmtDur } from '../utils.js';

// Barras de una sola serie: pomodoros por día o por mes, con tooltip al pasar el ratón
const W = 600, H = 130, PAD_L = 26, PAD_B = 18, PAD_T = 8;

function niceMax(v) {
  if (v <= 4) return 4;
  const step = v <= 10 ? 2 : v <= 25 ? 5 : v <= 50 ? 10 : v <= 100 ? 20 : 50;
  return Math.ceil(v / step) * step;
}

export default function BarChart({ data }) {
  const [hover, setHover] = useState(null);
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const plotW = W - PAD_L, plotH = H - PAD_B - PAD_T;
  const slot = plotW / data.length;
  const bw = Math.max(2, slot - 2);
  const y = (v) => PAD_T + plotH - (v / max) * plotH;
  const labelEvery = data.length > 12 ? 7 : 1;

  const bar = (x, top, w) => {
    const h = PAD_T + plotH - top;
    if (h <= 0) return '';
    const r = Math.min(4, w / 2, h);
    return `M${x} ${top + h} V${top + r} Q${x} ${top} ${x + r} ${top} H${x + w - r} Q${x + w} ${top} ${x + w} ${top + r} V${top + h} Z`;
  };

  return (
    <div className="chart" onMouseLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gráfico de pomodoros">
        {[0, max / 2, max].map((v) => (
          <g key={v}>
            <line x1={PAD_L} x2={W} y1={y(v)} y2={y(v)} className="grid" />
            <text x={PAD_L - 6} y={y(v) + 3} className="axis" textAnchor="end">{v}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = PAD_L + i * slot + 1;
          return (
            <g key={d.key} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0}>
              <rect x={PAD_L + i * slot} y={PAD_T} width={slot} height={plotH} fill="transparent" />
              <path d={bar(x, y(d.value), bw)} className={'bar' + (hover === i ? ' hot' : '') + (i === data.length - 1 ? ' last' : '')} />
              {i % labelEvery === (data.length - 1) % labelEvery && (
                <text x={x + bw / 2} y={H - 4} className="axis" textAnchor="middle">{d.label}</text>
              )}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="tip" style={{ left: `${((PAD_L + (hover + 0.5) * slot) / W) * 100}%` }}>
          <b>{data[hover].label}</b>
          <span>{data[hover].value} pomodoros · {fmtDur(data[hover].focus)}</span>
        </div>
      )}
    </div>
  );
}
