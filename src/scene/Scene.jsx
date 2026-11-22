import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Hourglass from './Hourglass.jsx';
import Weather from './Weather.jsx';
import City, { WIN } from './City.jsx';
import Clutter from './Clutter.jsx';

// ═════════ Escena: oficina de Tokio ═════════
// Por rendimiento va en capas: la ciudad (noche y atardecer) y el interior son
// SVG estáticos que el navegador pinta una sola vez; la lluvia/pétalos van en un
// canvas ligero; solo la pantalla, el reloj y el reloj de arena se actualizan.

const VB = { viewBox: '0 0 1600 900', preserveAspectRatio: 'xMidYMid slice' };

export default function Scene({ mode, timeText, modeInfo, progress, info, view, running, flips }) {
  return (
    <div className="scene" aria-hidden="true">
      <Baked><City variant="night" /></Baked>
      <div className="layer city-day"><Baked><City variant="day" /></Baked></div>
      <Weather mode={mode} />
      <Baked><Interior /></Baked>
      <Baked><Clutter /></Baked>
      <Dynamic timeText={timeText} modeInfo={modeInfo} progress={progress} info={info} view={view} running={running} flips={flips} />
      <div className="layer tint" />
      <Grain />
    </div>
  );
}

// Convierte un SVG estático en una imagen al montarse: el navegador ya no tiene que
// volver a dibujar miles de formas (y sus filtros) cada vez que se mueve la lluvia.
const Baked = memo(function Baked({ children }) {
  const ref = useRef(null);
  const [url, setUrl] = useState(null);
  useLayoutEffect(() => {
    const svg = ref.current && ref.current.querySelector('svg');
    if (!svg || typeof Blob === 'undefined') return undefined;
    const clone = svg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '100%');
    clone.setAttribute('height', '100%');
    clone.setAttribute('font-family', "'Yu Gothic UI','Yu Gothic','Meiryo','Hiragino Sans','Noto Sans JP',sans-serif");
    const u = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => setUrl(u);
    img.src = u;
    return () => URL.revokeObjectURL(u);
  }, []);
  return url
    ? <img className="layer baked" src={url} alt="" draggable="false" />
    : <div ref={ref} className="layer">{children}</div>;
});

// grano de película: una textura de ruido generada una vez y repetida
function Grain() {
  const url = useMemo(() => {
    try {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 128;
      const g = cv.getContext('2d');
      const img = g.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 18; // transparencia ya incluida: no hace falta otra capa
      }
      g.putImageData(img, 0, 0);
      return cv.toDataURL();
    } catch { return ''; }
  }, []);
  // grano + fugas de luz + viñeta en una sola capa (menos trabajo para el navegador)
  return <div className="layer finish" style={url ? { '--grain': 'url(' + url + ')' } : undefined} />;
}

// ── Interior de la oficina (estático) ──
const Interior = memo(function Interior() {
  const mullions = [230, 420, 610, 800, 990, 1180, 1370];
  return (
    <svg className="layer" {...VB}>
      <defs>
        <linearGradient id="gWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#262a3e" /><stop offset="1" stopColor="#1a1d2c" />
        </linearGradient>
        <linearGradient id="gDeskTop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d4d8e2" /><stop offset="1" stopColor="#aeb3c2" />
        </linearGradient>
        <linearGradient id="gDeskFront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#474c5e" /><stop offset="1" stopColor="#23262f" />
        </linearGradient>
        <linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".07" /><stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="gCeilLight" cx=".5" cy="0" r="1">
          <stop offset="0" stopColor="#dfe8ff" stopOpacity=".22" /><stop offset="1" stopColor="#dfe8ff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gSheet" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#eef2f8" /><stop offset="1" stopColor="#dde3ee" />
        </linearGradient>
      </defs>

      {/* pared con el hueco del ventanal */}
      <path d={`M0 0 H1600 V900 H0 Z M${WIN.x} ${WIN.y} V${WIN.y + WIN.h} H${WIN.x + WIN.w} V${WIN.y} Z`} fill="url(#gWall)" fillRule="evenodd" />

      {/* reflejos del cristal */}
      {mullions.slice(0, -1).map((x) => <path key={x} d={`M${x + 20} ${WIN.y} L${x + 70} ${WIN.y} L${x + 10} ${WIN.y + 300} L${x + 8} ${WIN.y + 200} Z`} fill="#fff" opacity=".035" />)}

      {/* estores enrollables */}
      <rect x="234" y="70" width="182" height="78" fill="#cfd4e0" opacity=".92" />
      <rect x="234" y="146" width="182" height="5" fill="#9aa1b3" />
      <rect x="994" y="70" width="182" height="46" fill="#cfd4e0" opacity=".92" />
      <rect x="994" y="114" width="182" height="5" fill="#9aa1b3" />
      <rect x="1184" y="70" width="182" height="120" fill="#cfd4e0" opacity=".92" />
      <rect x="1184" y="188" width="182" height="5" fill="#9aa1b3" />

      {/* perfiles del ventanal */}
      {mullions.map((x) => <rect key={x} x={x - 5} y={WIN.y} width="10" height={WIN.h} fill="#2d3145" />)}
      <rect x={WIN.x - 5} y={WIN.y - 6} width={WIN.w + 10} height="10" fill="#2d3145" />
      <rect x={WIN.x - 5} y={WIN.y + WIN.h - 4} width={WIN.w + 10} height="10" fill="#2d3145" />

      {/* techo con paneles de luz */}
      <rect width="1600" height="64" fill="#161827" />
      <g fill="#262a3c">{[0, 200, 400, 600, 800, 1000, 1200, 1400].map((x) => <rect key={x} x={x + 2} y="2" width="196" height="58" />)}</g>
      {[[90, 1], [490, 1], [890, 0], [1290, 1]].map(([x, on]) => (
        <g key={x}>
          <rect x={x} y="22" width="220" height="16" rx="2" fill={on ? '#eef3ff' : '#4a5068'} />
        </g>
      ))}

      {/* cartel colgante del departamento */}
      <line x1="715" y1="64" x2="715" y2="84" stroke="#888" strokeWidth="1.5" />
      <line x1="845" y1="64" x2="845" y2="84" stroke="#888" strokeWidth="1.5" />
      <rect x="690" y="84" width="180" height="42" rx="6" fill="#f4f1ea" stroke="#c9c3b5" strokeWidth="2" />
      <text x="780" y="110" textAnchor="middle" fontSize="20" fontWeight="900" fill="#2b3a67">企画部</text>
      <text x="780" y="121" textAnchor="middle" fontSize="7" letterSpacing="2" fill="#6b7396">PLANNING DIV. 2F</text>

      {/* zona de mesas del fondo */}
      <rect x={WIN.x} y="598" width={WIN.w} height="52" fill="#262938" />
      {[[290, 494, 92], [462, 502, 82], [655, 497, 92], [1020, 500, 88], [1205, 495, 94]].map(([x, y, w], i) => (
        <g key={x}>
          <rect x={x + w / 2 - 4} y={y + 46} width="8" height="12" fill="#1a1c27" />
          <rect x={x} y={y} width={w} height="50" rx="3" fill="#1d2030" />
          {i % 2 === 0 && <rect x={x} y={y} width={w} height="50" rx="3" fill="none" stroke="#7fd6ff" strokeOpacity=".25" strokeWidth="1.5" />}
        </g>
      ))}
      {[380, 560, 900, 1110, 1300].map((x) => <rect key={x} x={x} y="518" width="46" height="40" rx="10" fill="#22263a" />)}
      <rect x={WIN.x} y="545" width={WIN.w} height="55" fill="#3a3f57" />
      <rect x={WIN.x} y="541" width={WIN.w} height="6" fill="#596080" />
      {[370, 510, 650, 790, 930, 1070, 1210].map((x) => <rect key={x} x={x} y="547" width="2" height="53" fill="#2c3047" />)}

      {/* pared izquierda: pizarra */}
      <rect x="16" y="158" width="198" height="272" rx="3" fill="#eceff4" stroke="#9aa3b5" strokeWidth="5" />
      <rect x="12" y="428" width="206" height="9" rx="2" fill="#9aa3b5" />
      <rect x="40" y="422" width="22" height="6" rx="2" fill="#d9412f" /><rect x="68" y="422" width="22" height="6" rx="2" fill="#2b5fb8" /><rect x="96" y="422" width="22" height="6" rx="2" fill="#2f8a4f" />
      <text x="30" y="192" fontSize="19" fontWeight="900" fill="#d9412f">今週の目標</text>
      <line x1="30" y1="199" x2="150" y2="199" stroke="#d9412f" strokeWidth="2" />
      <g fontSize="13" fontWeight="700" fill="#2b5fb8">
        <text x="30" y="226">① 企画書 ✓</text>
        <text x="30" y="250">② 会議の準備</text>
        <text x="30" y="274">③ 〆切: 金曜</text>
      </g>
      <path d="M32 380 L60 360 L88 368 L116 336 L144 344" stroke="#2f8a4f" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <line x1="30" y1="390" x2="150" y2="390" stroke="#99a" strokeWidth="1.5" />
      <line x1="30" y1="300" x2="30" y2="390" stroke="#99a" strokeWidth="1.5" />
      <g>
        <rect x="160" y="216" width="40" height="38" fill="#ffe27a" transform="rotate(4 180 235)" />
        <rect x="158" y="262" width="40" height="38" fill="#ff9fbf" transform="rotate(-3 178 281)" />
        <rect x="162" y="308" width="40" height="38" fill="#9fe2ff" transform="rotate(2 182 327)" />
        <circle cx="180" cy="218" r="3" fill="#d9412f" /><circle cx="178" cy="264" r="3" fill="#2b5fb8" /><circle cx="182" cy="310" r="3" fill="#2f8a4f" />
      </g>

      {/* archivador */}
      <rect x="24" y="470" width="180" height="180" rx="3" fill="#7d8597" />
      <rect x="24" y="466" width="180" height="8" rx="2" fill="#a3aabb" />
      {[480, 538, 596].map((y) => (
        <g key={y}>
          <rect x="32" y={y} width="164" height="50" rx="2" fill="#8c94a7" />
          <rect x="94" y={y + 18} width="40" height="7" rx="3" fill="#545b6c" />
          <rect x="100" y={y + 6} width="28" height="9" fill="#e9ecf1" />
        </g>
      ))}
      <rect x="40" y="428" width="26" height="40" fill="#2b5fb8" /><rect x="68" y="432" width="26" height="36" fill="#d9412f" /><rect x="96" y="426" width="26" height="42" fill="#3b3f4e" />
      <path d="M160 468 L190 468 L186 440 L164 440 Z" fill="#e9ecf1" />
      <path d="M175 440 C160 420 150 400 160 380 C170 400 176 420 175 440 Z" fill="#3f8a55" />
      <path d="M175 440 C190 418 200 400 194 384 C182 400 176 420 175 440 Z" fill="#56a96a" />

      {/* pared derecha: póster y dispensador de agua */}
      <rect x="1400" y="120" width="170" height="200" fill="#f4f1ea" stroke="#3b3f4e" strokeWidth="6" />
      <text x="1485" y="172" textAnchor="middle" fontSize="30" fontWeight="900" fill="#d9412f">目標達成</text>
      <text x="1485" y="192" textAnchor="middle" fontSize="10" letterSpacing="2" fill="#555">MONTHLY GOAL</text>
      {[[1420, 60], [1450, 85], [1480, 70], [1510, 110], [1540, 125]].map(([x, h]) => <rect key={x} x={x} y={300 - h} width="18" height={h} fill="#2b5fb8" />)}
      <path d="M1460 404 h50 v-40 a25 12 0 0 0 -50 0 Z" fill="#8ec9ff" opacity=".85" />
      <rect x="1440" y="404" width="90" height="246" rx="6" fill="#e8edf3" />
      <rect x="1452" y="440" width="66" height="40" rx="4" fill="#cdd5e0" />
      <rect x="1466" y="452" width="10" height="14" fill="#d9412f" /><rect x="1494" y="452" width="10" height="14" fill="#2b5fb8" />

      {/* luz de los techos sobre la pared */}
      <rect x="0" y="560" width="1600" height="90" fill="#000" opacity=".12" />

      {/* escritorio */}
      <polygon points="30,648 1570,648 1600,700 0,700" fill="url(#gDeskTop)" />
      <rect x="0" y="699" width="1600" height="3" fill="#e6e9f0" opacity=".7" />
      <rect x="0" y="702" width="1600" height="198" fill="url(#gDeskFront)" />

      {/* bandeja de documentos */}
      <rect x="50" y="632" width="140" height="18" rx="2" fill="#2f3342" />
      <rect x="58" y="624" width="124" height="10" fill="#f4f6fa" />
      <rect x="56" y="604" width="4" height="30" fill="#2f3342" /><rect x="180" y="604" width="4" height="30" fill="#2f3342" />
      <rect x="50" y="600" width="140" height="10" rx="2" fill="#2f3342" />
      <rect x="62" y="592" width="120" height="9" fill="#fff" transform="rotate(-1.5 122 596)" />

      {/* teléfono */}
      <path d="M206 660 L214 624 L300 624 L308 660 Z" fill="#3b3f4e" />
      <rect x="212" y="612" width="46" height="16" rx="7" fill="#2a2d38" />
      <rect x="266" y="630" width="30" height="10" rx="2" fill="#9fc4a8" />
      <g fill="#6b7080">{[0, 1, 2].map((c) => [0, 1, 2].map((r) => <circle key={`${c}${r}`} cx={226 + c * 12} cy={638 + r * 7} r="2.3" />))}</g>

      {/* segundo monitor (hoja de cálculo) */}
      <rect x="436" y="604" width="18" height="46" fill="#2f333f" />
      <ellipse cx="445" cy="652" rx="46" ry="7" fill="#3a3e4c" />
      <polygon points="326,424 558,402 558,612 326,602" fill="#23262f" />
      <polygon points="336,434 548,414 548,600 336,592" fill="url(#gSheet)" />
      <g stroke="#c4ccdb" strokeWidth="1">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <line key={i} x1="336" y1={452 + i * 18} x2="548" y2={433 + i * 18} />)}
        {[0, 1, 2, 3].map((i) => <line key={i} x1={378 + i * 42} y1={430 - i * 4} x2={378 + i * 42} y2={594 - i * 1} />)}
      </g>
      <polygon points="336,434 548,414 548,428 336,448" fill="#2f8a4f" opacity=".85" />
      {[[470, 40], [490, 62], [510, 50], [530, 80]].map(([x, h]) => <rect key={x} x={x} y={588 - h} width="12" height={h} fill="#2b5fb8" opacity=".75" />)}

      {/* monitor principal (la pantalla la dibuja la capa dinámica) */}
      <path d="M760 630 L800 630 L812 656 L748 656 Z" fill="#2f333f" />
      <ellipse cx="780" cy="657" rx="76" ry="9" fill="#3a3e4c" />
      <rect x="568" y="378" width="424" height="254" rx="10" fill="#23262f" />
      <rect x="568" y="378" width="424" height="254" rx="10" fill="none" stroke="#3a3e4c" strokeWidth="3" />
      <text x="780" y="625" fontSize="8" textAnchor="middle" fill="#6b7080" letterSpacing="3">SAKURA</text>
      <g transform="rotate(6 985 375)">
        <rect x="960" y="350" width="50" height="46" fill="#ffd96b" />
        <text x="985" y="370" fontSize="10" textAnchor="middle" fill="#6b4a1a" fontWeight="700">会議</text>
        <text x="985" y="385" fontSize="10" textAnchor="middle" fill="#6b4a1a" fontWeight="700">15:00</text>
      </g>
      <g transform="rotate(-8 568 598)">
        <rect x="546" y="576" width="42" height="42" fill="#ff9fbf" />
        <text x="567" y="602" fontSize="11" textAnchor="middle" fill="#7a2a4a" fontWeight="700">締切!</text>
      </g>

      {/* teclado y ratón */}
      <polygon points="640,668 920,668 946,693 614,693" fill="#2c2f3b" />
      <g stroke="#41465a" strokeWidth="1.5">
        <line x1="640" y1="675" x2="922" y2="675" /><line x1="632" y1="681" x2="930" y2="681" /><line x1="624" y1="687" x2="938" y2="687" />
      </g>
      <ellipse cx="975" cy="686" rx="14" ry="9" fill="#2c2f3b" />

      {/* vaso de café para llevar */}
      <ellipse cx="1150" cy="662" rx="30" ry="5" fill="#000" opacity=".2" />
      <path d="M1128 608 L1172 608 L1166 662 L1134 662 Z" fill="#f3efe8" />
      <path d="M1131 626 L1169 626 L1167 646 L1133 646 Z" fill="#a0704f" />
      <circle cx="1150" cy="636" r="5" fill="#ff9fbf" />
      <rect x="1124" y="600" width="52" height="10" rx="3" fill="#e2ddd3" />
      <path d="M1142 592 q-6 -10 0 -20 M1156 592 q6 -10 0 -20" stroke="#fff" strokeWidth="2.5" fill="none" opacity=".22" strokeLinecap="round" />

      {/* lapicero */}
      <rect x="1292" y="618" width="30" height="40" rx="3" fill="#3b3f4e" />
      <line x1="1298" y1="618" x2="1294" y2="590" stroke="#2b5fb8" strokeWidth="3" />
      <line x1="1307" y1="618" x2="1309" y2="586" stroke="#d9412f" strokeWidth="3" />
      <line x1="1316" y1="618" x2="1322" y2="594" stroke="#f2c14e" strokeWidth="3" />

      {/* acreditación */}
      <path d="M1330 650 Q1360 630 1395 652" stroke="#d9412f" strokeWidth="2.5" fill="none" />
      <rect x="1350" y="648" width="40" height="22" rx="3" fill="#dfeaf7" transform="rotate(-6 1370 659)" />
      <rect x="1354" y="652" width="12" height="13" fill="#8fa3bf" transform="rotate(-6 1370 659)" />

      {/* planta pequeña */}
      <path d="M1446 620 L1500 620 L1494 660 L1452 660 Z" fill="#e9ecf1" />
      <path d="M1473 620 C1455 600 1450 580 1462 566 C1472 584 1474 602 1473 620 Z" fill="#3f8a55" />
      <path d="M1473 620 C1492 602 1500 584 1494 570 C1480 584 1474 602 1473 620 Z" fill="#56a96a" />
      <path d="M1473 620 C1460 612 1446 608 1440 596 C1458 596 1468 606 1473 620 Z" fill="#66b97a" />

      {/* reflejo general del cristal */}
      <rect x={WIN.x} y={WIN.y} width={WIN.w} height={WIN.h - 60} fill="url(#gGlass)" pointerEvents="none" />
    </svg>
  );
});

// ── Capa dinámica: pantalla, reloj de pared, calendario de mesa y reloj de arena ──
function Dynamic({ timeText, modeInfo, progress, info, view, running, flips }) {
  const digital = view !== 'arena';
  return (
    <svg className="layer" {...VB}>
      <defs>
        <radialGradient id="gScrGlow">
          <stop offset="0" className="scrstop" stopOpacity=".22" /><stop offset="1" className="scrstop" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="gScrIn" cx=".5" cy=".45" r=".7">
          <stop offset="0" stopColor="#18243d" /><stop offset="1" stopColor="#0a101d" />
        </radialGradient>
        <filter id="scrGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1.4" fill="#000" opacity=".3" />
        </pattern>
        <clipPath id="cScr"><rect x="588" y="398" width="384" height="214" rx="6" /></clipPath>
        <linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9a5f3e" /><stop offset="1" stopColor="#5e3622" />
        </linearGradient>
      </defs>

      <ellipse cx="780" cy="660" rx="300" ry="34" fill="url(#gScrGlow)" />
      <rect x="588" y="398" width="384" height="214" rx="6" fill="#0b1120" />
      <g clipPath="url(#cScr)">
        <rect x="588" y="398" width="384" height="214" fill="url(#gScrIn)" />
        <g className="scr" filter="url(#scrGlow)">
          {digital ? (
            <>
              <text x="780" y="442" fontSize="21" textAnchor="middle">{modeInfo.jp} · {modeInfo.es}</text>
              <text x="780" y="536" fontSize="94" textAnchor="middle">{timeText}</text>
            </>
          ) : (
            <>
              <text x="780" y="514" fontSize="86" textAnchor="middle">{modeInfo.jp}</text>
              <text x="780" y="545" fontSize="16" textAnchor="middle" opacity=".7">{modeInfo.es} · 砂時計</text>
            </>
          )}
          <rect x="620" y="560" width={(320 * progress).toFixed(1)} height="10" rx="5" />
        </g>
        <rect x="620" y="560" width="320" height="10" rx="5" fill="#fff" opacity=".12" />
        <text className="scr" x="780" y="596" fontSize="15" textAnchor="middle" opacity=".7">{info}</text>
        <rect x="588" y="398" width="384" height="214" fill="url(#scan)" />
      </g>
      <circle cx="966" cy="621" r="3" fill={running ? '#5dff9a' : '#ffb84a'} />

      <WallClock />
      {view !== 'digital' && <Hourglass progress={progress} running={running} flips={flips} />}
    </svg>
  );
}

function WallClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
  const ticks = useMemo(() => Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 * Math.PI) / 180, r1 = i % 3 === 0 ? 24 : 27;
    return { x1: 115 + r1 * Math.sin(a), y1: 110 - r1 * Math.cos(a), x2: 115 + 30 * Math.sin(a), y2: 110 - 30 * Math.cos(a), w: i % 3 === 0 ? 2.5 : 1.2 };
  }), []);
  const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
  return (
    <g>
      {/* reloj de pared */}
      <circle cx="115" cy="110" r="38" fill="#3a3f52" />
      <circle cx="115" cy="110" r="33" fill="#f6f7fa" />
      {ticks.map((t, i) => <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} stroke="#2b2f3d" strokeWidth={t.w} />)}
      <line x1="115" y1="110" x2="115" y2="92" stroke="#2b2f3d" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${h * 30} 115 110)`} />
      <line x1="115" y1="110" x2="115" y2="84" stroke="#2b2f3d" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${m * 6} 115 110)`} />
      <line x1="115" y1="116" x2="115" y2="82" stroke="#e0453a" strokeWidth="1.2" strokeLinecap="round" transform={`rotate(${s * 6} 115 110)`} />
      <circle cx="115" cy="110" r="2.5" fill="#e0453a" />

      {/* calendario de mesa */}
      <path d="M1195 658 L1203 604 L1265 604 L1273 658 Z" fill="#fbf7ef" />
      <path d="M1203 604 L1265 604 L1263 618 L1205 618 Z" fill="#e0453a" />
      <text x="1234" y="615" fontSize="9" textAnchor="middle" fill="#fff" fontWeight="700">{now.getMonth() + 1}月</text>
      <text x="1234" y="644" fontSize="24" textAnchor="middle" fill="#2b2238" fontWeight="900">{now.getDate()}</text>
      <text x="1234" y="654" fontSize="7" textAnchor="middle" fill="#e0453a" fontWeight="700">{WEEK[now.getDay()]}曜日</text>
    </g>
  );
}
