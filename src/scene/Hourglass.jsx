import { useEffect, useRef, useState } from 'react';

// Reloj de arena sobre el escritorio. La arena baja según el progreso
// y se da la vuelta cada vez que cambia el modo (trabajo ↔ descanso).
const CX = 1050, NECK = 555, TOP = 470, BOT = 640;
const GLASS = `M1012 ${TOP} C1012 518 1045 538 1045 ${NECK} C1045 572 1012 592 1012 ${BOT} L1088 ${BOT} C1088 592 1055 572 1055 ${NECK} C1055 538 1088 518 1088 ${TOP} Z`;

export default function Hourglass({ progress, running, flips }) {
  const [flipping, setFlipping] = useState(false);
  const prev = useRef(flips);

  useEffect(() => {
    if (flips === prev.current) return undefined;
    prev.current = flips;
    setFlipping(true);
    const id = setTimeout(() => setFlipping(false), 900);
    return () => clearTimeout(id);
  }, [flips]);

  // durante el giro se dibuja lleno abajo: al girar 180° queda lleno arriba
  const p = flipping ? 1 : progress;
  const topH = 70 * Math.pow(1 - p, 0.6);
  const topY = NECK - topH;
  const botH = 62 * Math.pow(p, 0.8);
  const dip = running && !flipping ? 5 : 0;
  const flowing = running && !flipping && p < 0.999;

  return (
    <g>
      <ellipse cx={CX} cy="657" rx="60" ry="7" fill="#000" opacity=".25" />
      <g className={flipping ? 'hg hg-flip' : 'hg'}>
        <clipPath id="hgGlass"><path d={GLASS} /></clipPath>
        {/* poste trasero */}
        <rect x={CX - 2} y="470" width="4" height="170" fill="#5e3622" opacity=".7" />
        <path d={GLASS} fill="rgba(210,230,255,.10)" />
        <g clipPath="url(#hgGlass)">
          {topH > 0.5 && (
            <path className="sand" d={`M1000 ${topY} Q${CX} ${topY + dip} 1100 ${topY} L1100 ${NECK + 1} L1000 ${NECK + 1} Z`} />
          )}
          {botH > 0.3 && (
            <path className="sand" d={`M1000 ${BOT + 1} L1000 ${BOT + 1 - botH * 0.55} Q${CX} ${BOT + 1 - botH * 1.45} 1100 ${BOT + 1 - botH * 0.55} L1100 ${BOT + 1} Z`} />
          )}
          {flowing && (
            <line className="sand-stream" x1={CX} y1={NECK} x2={CX} y2={BOT - botH * 1.05} />
          )}
        </g>
        <path d={GLASS} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" />
        <path d="M1020 482 C1022 512 1036 530 1041 545" stroke="#fff" strokeWidth="3" opacity=".35" fill="none" strokeLinecap="round" />
        <path d="M1021 632 C1022 606 1032 590 1040 578" stroke="#fff" strokeWidth="2.5" opacity=".25" fill="none" strokeLinecap="round" />
        {/* estructura de madera */}
        <rect x="996" y="456" width="108" height="15" rx="4" fill="url(#gWood)" />
        <rect x="996" y="639" width="108" height="15" rx="4" fill="url(#gWood)" />
        <rect x="1002" y="470" width="6" height="170" rx="2" fill="#7a4a30" />
        <rect x="1092" y="470" width="6" height="170" rx="2" fill="#7a4a30" />
        <circle cx="1005" cy="463" r="3" fill="#e0b070" /><circle cx="1095" cy="463" r="3" fill="#e0b070" />
        <circle cx="1005" cy="647" r="3" fill="#e0b070" /><circle cx="1095" cy="647" r="3" fill="#e0b070" />
      </g>
    </g>
  );
}
