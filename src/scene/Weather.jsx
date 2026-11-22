import { useEffect, useRef } from 'react';

// Lluvia (trabajo) o pétalos (descanso) vistos a través de la ventana.
// Un solo <canvas> a 30 fps: mucho más ligero que animar elementos SVG.
const WIN = { x: 230, y: 70, w: 1140, h: 490 };
const FPS = 30;

export default function Weather({ mode }) {
  const ref = useRef(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv.getContext('2d');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W = 0, H = 0, s = 1, ox = 0, oy = 0, dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      s = Math.max(W / 1600, H / 900);
      ox = (W - 1600 * s) / 2; oy = (H - 900 * s) / 2;
    };
    resize();
    window.addEventListener('resize', resize);

    const R = (a, b) => a + Math.random() * (b - a);
    const drops = Array.from({ length: 70 }, () => ({ x: R(WIN.x, WIN.x + WIN.w + 60), y: R(WIN.y, WIN.y + WIN.h), len: R(14, 26), v: R(520, 760) }));
    const petals = Array.from({ length: 16 }, () => ({
      x: R(WIN.x - 100, WIN.x + WIN.w), y: R(WIN.y, WIN.y + WIN.h), vx: R(25, 60), vy: R(18, 40),
      r: R(0, 6.28), vr: R(-1.5, 1.5), size: R(5, 9), ph: R(0, 6.28),
    }));
    let rainA = mode === 'trabajo' ? 1 : 0;

    let raf, last = 0, acc = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - (last || now)) / 1000);
      last = now;
      acc += dt;
      if (acc < 1 / FPS) return;
      const step = acc; acc = 0;
      draw(step);
    };

    const draw = (dt) => {
      const target = modeRef.current === 'trabajo' ? 1 : 0;
      rainA += Math.sign(target - rainA) * Math.min(Math.abs(target - rainA), dt / 1.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(s * dpr, 0, 0, s * dpr, ox * dpr, oy * dpr);
      ctx.save();
      ctx.beginPath(); ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h); ctx.clip();

      if (rainA > 0.01) {
        ctx.strokeStyle = `rgba(185,198,255,${0.42 * rainA})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (const d of drops) {
          d.y += d.v * dt; d.x -= d.v * 0.085 * dt;
          if (d.y > WIN.y + WIN.h) { d.y = WIN.y - d.len; d.x = R(WIN.x, WIN.x + WIN.w + 60); }
          ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 2.5, d.y + d.len);
        }
        ctx.stroke();
      }
      if (rainA < 0.99) {
        ctx.globalAlpha = 1 - rainA;
        for (const p of petals) {
          p.ph += dt; p.r += p.vr * dt;
          p.x += (p.vx + Math.sin(p.ph) * 20) * dt; p.y += p.vy * dt;
          if (p.x > WIN.x + WIN.w + 20 || p.y > WIN.y + WIN.h + 20) { p.x = R(WIN.x - 120, WIN.x + WIN.w * 0.6); p.y = WIN.y - 10; }
          ctx.save();
          ctx.translate(p.x, p.y); ctx.rotate(p.r);
          ctx.fillStyle = '#ffb3cc';
          ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, 6.283); ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    };

    if (reduce) draw(0); else raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={ref} className="layer" aria-hidden="true" />;
}
