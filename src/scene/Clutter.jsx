import { memo } from 'react';

// Desorden de oficina (estático): cables, notas por todas partes, cajas,
// latas, bolas de papel... Va en su propia capa encima del interior.
const VB = { viewBox: '0 0 1600 900', preserveAspectRatio: 'xMidYMid slice' };

const Note = ({ x, y, r = 0, c = '#ffe27a', s = 26, t, tc = '#5a4520', fs = 8 }) => (
  <g transform={`rotate(${r} ${x + s / 2} ${y + s / 2})`}>
    <rect x={x} y={y} width={s} height={s} fill={c} />
    <rect x={x} y={y} width={s} height="4" fill="#000" opacity=".06" />
    {t && <text x={x + s / 2} y={y + s / 2 + 3} fontSize={fs} textAnchor="middle" fontWeight="700" fill={tc}>{t}</text>}
  </g>
);

export default memo(function Clutter() {
  return (
    <svg className="layer" {...VB}>
      {/* cables y bandeja por el techo */}
      <g stroke="#0b0c15" fill="none" strokeLinecap="round">
        <path d="M0 60 Q260 84 520 62 T1040 64 T1600 58" strokeWidth="3" />
        <path d="M120 62 Q380 96 640 64" strokeWidth="2" />
        <path d="M900 63 Q1150 100 1400 62" strokeWidth="2.5" />
      </g>
      <rect x="940" y="58" width="300" height="8" fill="#20232f" />

      {/* salida de emergencia */}
      <rect x="1120" y="26" width="70" height="28" rx="2" fill="#1f9d55" />
      <text x="1147" y="45" fontSize="12" fontWeight="900" fill="#fff" textAnchor="middle">非常口</text>
      <text x="1181" y="45" fontSize="11" fontWeight="900" fill="#fff" textAnchor="middle">→</text>

      {/* papeles pegados en el cristal */}
      <g transform="rotate(-4 470 500)">
        <rect x="440" y="470" width="58" height="76" fill="#f7f7f2" opacity=".92" />
        <rect x="462" y="464" width="16" height="10" fill="#e8e0a0" opacity=".8" />
        {[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="448" y={486 + i * 9} width={i % 2 ? 30 : 42} height="2.5" fill="#99a" />)}
      </g>
      <Note x={880} y={482} r={8} c="#9fe2ff" t="TODO" tc="#1d4f6b" />
      <Note x={912} y={500} r={-6} c="#ffe27a" t="!!" />
      <Note x={250} y={500} r={-10} c="#ff9fbf" t="♡" tc="#7a2a4a" fs={11} />

      {/* pizarra: garabatos, flechas, dibujos */}
      <g stroke="#2b5fb8" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M120 222 q20 -14 34 4" /><path d="M150 222 l6 4 l-7 3" />
        <ellipse cx="62" cy="250" rx="40" ry="12" stroke="#d9412f" />
        <path d="M100 290 q30 20 50 0 M110 300 l-4 6" stroke="#2f8a4f" />
        <path d="M40 300 l14 0 M47 293 l0 14" stroke="#d9412f" strokeWidth="2.5" />
      </g>
      <g stroke="#222" strokeWidth="1.6" fill="none">
        <circle cx="70" cy="330" r="13" /><path d="M59 321 l3 -9 l5 6 M81 321 l-3 -9 l-5 6" />
        <circle cx="65" cy="328" r="1.2" fill="#222" /><circle cx="75" cy="328" r="1.2" fill="#222" /><path d="M66 335 q4 3 8 0" />
      </g>
      <text x="96" y="346" fontSize="11" fontWeight="900" fill="#d9412f">がんばれ!</text>
      <g transform="rotate(5 186 395)">
        <rect x="160" y="370" width="54" height="66" fill="#fff" stroke="#ccd" />
        <path d="M168 424 L178 404 L188 412 L198 386 L206 392" stroke="#d9412f" strokeWidth="2" fill="none" />
        <circle cx="187" cy="372" r="4" fill="#2b5fb8" />
      </g>

      {/* cajas de cartón al fondo */}
      <g>
        <rect x="1218" y="600" width="64" height="48" fill="#b98a5a" />
        <rect x="1248" y="600" width="4" height="48" fill="#d8c08a" />
        <rect x="1228" y="616" width="22" height="12" fill="#f4efe0" />
        <text x="1239" y="625" fontSize="7" fontWeight="900" textAnchor="middle" fill="#333">資料</text>
        <rect x="1226" y="562" width="56" height="40" fill="#c99a68" transform="rotate(-6 1254 582)" />
        <rect x="1252" y="562" width="4" height="40" fill="#e0c890" transform="rotate(-6 1254 582)" />
        <rect x="1286" y="616" width="44" height="32" fill="#a77b4f" />
      </g>
      {/* papeles sobre las mamparas del fondo */}
      <g fill="#e9ecf1">
        <rect x="300" y="532" width="40" height="9" transform="rotate(-3 320 536)" /><rect x="304" y="526" width="36" height="7" />
        <rect x="770" y="533" width="46" height="8" /><rect x="774" y="527" width="40" height="7" transform="rotate(4 794 530)" />
        <rect x="1120" y="533" width="34" height="8" />
      </g>

      {/* cables sobre la mesa */}
      <g stroke="#15171f" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M445 655 Q600 700 762 660" />
        <path d="M300 656 Q240 698 90 702" />
        <path d="M800 660 Q900 702 1180 694 T1600 700" strokeWidth="2.5" />
      </g>

      {/* notas alrededor del monitor */}
      <Note x={548} y={384} r={-12} c="#9fe2ff" s={24} t="A案" tc="#1d4f6b" />
      <Note x={968} y={560} r={10} c="#b8f0a0" s={24} t="済" tc="#2f5a20" fs={10} />
      <Note x={966} y={404} r={-5} c="#ff9fbf" s={22} t="TEL" tc="#7a2a4a" fs={7} />
      <Note x={330} y={398} r={-9} c="#ffe27a" s={26} t="〆切" fs={9} />

      {/* auriculares */}
      <g fill="none" stroke="#23252f" strokeLinecap="round">
        <path d="M300 690 Q340 640 386 684" strokeWidth="6" />
        <ellipse cx="300" cy="688" rx="12" ry="8" fill="#2c2f3b" stroke="none" />
        <ellipse cx="386" cy="684" rx="12" ry="8" fill="#2c2f3b" stroke="none" />
        <ellipse cx="300" cy="686" rx="6" ry="3.5" fill="#ff6fae" stroke="none" />
      </g>

      {/* lata de bebida energética */}
      <rect x="500" y="624" width="20" height="36" rx="3" fill="#2b8fd9" />
      <rect x="500" y="636" width="20" height="10" fill="#f2c14e" />
      <ellipse cx="510" cy="624" rx="10" ry="3" fill="#c9d2dd" />
      <text x="510" y="644" fontSize="7" textAnchor="middle" fontWeight="900" fill="#1a3a6a">ZAP</text>

      {/* bolas de papel arrugado */}
      {[[590, 682, 9], [1112, 680, 8], [1130, 690, 6], [210, 686, 8]].map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill="#eef0f4" />
          <path d={`M${x - r * 0.6} ${y - 1} l${r * 0.5} ${r * 0.4} l${r * 0.4} ${-r * 0.6} M${x - 2} ${y + r * 0.5} l${r * 0.6} ${-r * 0.2}`} stroke="#b8bcc8" strokeWidth="1" fill="none" />
        </g>
      ))}

      {/* cuaderno abierto */}
      <polygon points="1000,668 1100,668 1112,694 988,694" fill="#f8f6ef" />
      <line x1="1050" y1="668" x2="1050" y2="694" stroke="#c9c3b5" strokeWidth="1.5" />
      <g stroke="#9aa6c0" strokeWidth="1">
        {[674, 680, 686].map((y) => <g key={y}><line x1="996" y1={y} x2="1044" y2={y} /><line x1="1056" y1={y} x2="1104" y2={y} /></g>)}
      </g>

      {/* bolsa de patatas */}
      <path d="M1516 624 L1566 620 L1570 664 L1514 668 Z" fill="#ff8a3d" />
      <path d="M1516 624 l50 -4 l0 6 l-50 4 Z" fill="#ffb070" />
      <text x="1542" y="650" fontSize="10" fontWeight="900" textAnchor="middle" fill="#7a2a10" transform="rotate(-4 1542 646)">ポテチ</text>

      {/* notas sueltas sobre la mesa */}
      <Note x={612} y={694} r={18} c="#ffe27a" s={20} />
      <Note x={1260} y={668} r={-14} c="#9fe2ff" s={20} />
      <Note x={1408} y={676} r={9} c="#ff9fbf" s={18} />

      {/* clip y gomas */}
      <path d="M940 702 l18 -4 a3 3 0 0 1 1 6 l-16 4 a2 2 0 0 1 -1 -4 l14 -3" stroke="#aab" strokeWidth="1.5" fill="none" />
    </svg>
  );
});
