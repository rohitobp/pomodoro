/**
 * Listens to every generated sound by measuring it: loudness (ITU BS.1770), peaks, balance and
 * a spectrogram. `npm run audio` prints the table; `-- --pictures` also writes spectrograms to art/tmp/audio.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { build } from "esbuild";
import sharp from "sharp";
import { AMBIENCE_IDS } from "../src/audio/ambience";
import { STYLE_IDS } from "../src/audio/styles";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const ENTRY = `
import { createRig, chime } from "@/audio/rig";
import { Generator } from "@/audio/music";
import { Ambient } from "@/audio/ambience";
const SR = 48000;
function kweight(d) {
  const f = (x, b0, b1, b2, a1, a2) => { let x1=0,x2=0,y1=0,y2=0; const y = new Float32Array(x.length); for (let i=0;i<x.length;i++){ const v=b0*x[i]+b1*x1+b2*x2-a1*y1-a2*y2; x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v;} return y; };
  return f(f(d, 1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585), 1, -2, 1, -1.99004745483398, 0.99007225036621);
}
function loudness(ch) {
  const k = ch.map(kweight), n = SR*0.4, hop = SR*0.1, e = [];
  for (let i=0;i+n<=k[0].length;i+=hop) { let s=0; for (const c of k) { let q=0; for (let j=i;j<i+n;j++) q+=c[j]*c[j]; s+=q/n; } e.push(s); }
  const lu = (x) => -0.691+10*Math.log10(x||1e-12), avg = (a) => a.reduce((x,y)=>x+y,0)/(a.length||1);
  const a = e.filter(x=>lu(x)>-70), g = a.filter(x=>lu(x)>lu(avg(a))-10);
  const st = e.map(lu);
  return { lufs: lu(avg(g)), loudest: Math.max(...st) };
}
function fft(re, im) { const n=re.length; for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}} for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let cr=1,ci=0;for(let k=0;k<l/2;k++){const p=i+k,q=p+l/2,xr=re[q]*cr-im[q]*ci,xi=re[q]*ci+im[q]*cr;re[q]=re[p]-xr;im[q]=im[p]-xi;re[p]+=xr;im[p]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t;}}} }
function spectrum(d, cols, rows) {
  const N=4096, win=Float32Array.from({length:N},(_,i)=>0.5-0.5*Math.cos(2*Math.PI*i/N)), pic=new Uint8Array(cols*rows), bands=[0,0,0,0,0];
  const edges=[0,150,600,2500,7000,24000];
  for (let c=0;c<cols;c++) { const at=Math.floor((d.length-N)*c/cols), re=new Float32Array(N), im=new Float32Array(N); for(let i=0;i<N;i++) re[i]=d[at+i]*win[i]; fft(re,im);
    const m=new Float32Array(N/2); for(let i=0;i<N/2;i++){ m[i]=re[i]*re[i]+im[i]*im[i]; const f=i*SR/N; for(let b=0;b<5;b++) if(f>=edges[b]&&f<edges[b+1]) bands[b]+=m[i]; }
    for (let r=0;r<rows;r++) { const f0=40*(16000/40)**(r/rows), f1=40*(16000/40)**((r+1)/rows); let p=0; for(let i=Math.floor(f0*N/SR);i<=Math.ceil(f1*N/SR);i++) p=Math.max(p,m[i]||0); pic[(rows-1-r)*cols+c]=Math.max(0,Math.min(255,(10*Math.log10(p+1e-9)+30)*3.4)); } }
  const s=bands.reduce((a,b)=>a+b,0)||1; return { pic:[...pic], bands:bands.map(b=>Math.round(100*b/s)) };
}
window.listen = async (kind, id, seconds, volume, pictures, raw) => {
  const ctx = new OfflineAudioContext(2, SR*seconds, SR), rig = createRig(ctx);
  if (raw) { rig.master.disconnect(); rig.master.connect(ctx.destination); }
  const pump = (x) => { x.fill(0.6); for (let t = 0.5; t < seconds; t += 0.5) ctx.suspend(t).then(() => { x.fill(t + 0.6); ctx.resume(); }); };
  if (kind === "music") { const g = new Generator(rig, id); g.start(); g.volume(volume, 0.05); pump(g); }
  else if (kind === "chime") { const [w,k] = id.split("/"); chime(rig, w, k); }
  else { const a = new Ambient(rig, id); a.volume(volume, 0.05); pump(a); }
  const t0 = performance.now(), b = await ctx.startRendering(), cost = (performance.now()-t0)/1000/seconds;
  const ch = [b.getChannelData(0), b.getChannelData(1)];
  let peak=0, bad=0, l=0, r=0, x=0; for (let i=0;i<b.length;i++) { const p=ch[0][i], q=ch[1][i]; if (!Number.isFinite(p)||!Number.isFinite(q)) bad++; peak=Math.max(peak,Math.abs(p),Math.abs(q)); l+=p*p; r+=q*q; x+=p*q; }
  const s = spectrum(ch[0], pictures ? 700 : 200, 150);
  return { id, ...loudness(ch), peak, bad, width: 1 - x/Math.sqrt(l*r||1), tilt: 10*Math.log10((l||1e-9)/(r||1e-9)), cost, bands: s.bands, pic: pictures ? s.pic : null };
};`;

export type Heard = { id: string; lufs: number; loudest: number; peak: number; bad: number; width: number; tilt: number; cost: number; bands: number[]; pic: number[] | null };

export async function openEar(pages = 6) {
  const out = await build({ stdin: { contents: ENTRY, resolveDir: ROOT, loader: "ts" }, bundle: true, write: false, format: "iife", alias: { "@": join(ROOT, "src") }, logLevel: "error" });
  const browser = await chromium.launch({ channel: "chrome" });
  const tabs = await Promise.all(Array.from({ length: pages }, async () => {
    const p = await browser.newPage();
    p.on("pageerror", (e) => console.error("page error:", e.message));
    await p.addScriptTag({ content: out.outputFiles[0].text });
    return p;
  }));
  return {
    async hear(jobs: { kind: "music" | "ambience" | "chime"; id: string; seconds: number; volume?: number; raw?: boolean }[], pictures = false) {
      const res: Heard[] = [];
      let i = 0;
      await Promise.all(tabs.map(async (tab) => {
        while (i < jobs.length) {
          const n = i++;
          const j = jobs[n];
          res[n] = (await tab.evaluate(([k, id, s, v, p, r]) => (window as never as { listen(...a: unknown[]): unknown }).listen(k, id, s, v, p, r), [j.kind, j.id, j.seconds, j.volume ?? 1, pictures, j.raw ?? false] as const)) as Heard;
        }
      }));
      return res;
    },
    close: () => browser.close(),
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].toLowerCase()) {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const pictures = process.argv.includes("--pictures");
  const ear = await openEar();
  const jobs = [
    ...STYLE_IDS.map((id) => ({ kind: "music" as const, id: id as string, seconds: 48, raw: true })),
    ...AMBIENCE_IDS.map((id) => ({ kind: "ambience" as const, id: id as string, seconds: 40, raw: true })),
    ...["tokyo", "dark-fantasy", "anime"].flatMap((w) => ["focus", "break"].map((k) => ({ kind: "chime" as const, id: `${w}/${k}`, seconds: 7, raw: true }))),
  ].filter((j) => !only.length || only.includes(j.id));
  const res = await ear.hear(jobs, pictures);
  await ear.close();
  console.log("sound".padEnd(22), "LUFS".padStart(6), "loudest".padStart(8), "peak dB".padStart(8), "width".padStart(6), "L-R dB".padStart(7), "cpu%".padStart(6), "  <150 <600 <2.5k <7k  up");
  for (const r of res) console.log(r.id.padEnd(22), r.lufs.toFixed(1).padStart(6), r.loudest.toFixed(1).padStart(8), (20 * Math.log10(r.peak || 1e-9)).toFixed(1).padStart(8), r.width.toFixed(2).padStart(6), r.tilt.toFixed(1).padStart(7), (r.cost * 100).toFixed(1).padStart(6), "  " + r.bands.map((b) => String(b).padStart(4)).join(" "), r.bad ? `BAD ${r.bad}` : "");
  if (pictures) {
    const dir = join(ROOT, "art/tmp/audio");
    await mkdir(dir, { recursive: true });
    const H = 150;
    const tiles = await Promise.all(res.map(async (r) => ({ id: r.id, png: await sharp(Buffer.from(r.pic!), { raw: { width: 700, height: H, channels: 1 } }).png().toBuffer() })));
    for (let i = 0; i < tiles.length; i += 8) {
      const part = tiles.slice(i, i + 8);
      const label = (s: string) => Buffer.from(`<svg width="700" height="16"><text x="4" y="12" font-family="Arial" font-size="12" fill="#fff">${s}</text></svg>`);
      const layers = part.flatMap((t, k) => {
        const left = (k % 2) * 710;
        const top = Math.floor(k / 2) * (H + 22);
        return [{ input: label(t.id), left, top }, { input: t.png, left, top: top + 16 }];
      });
      await writeFile(join(dir, `page-${i / 8 + 1}.png`), await sharp({ create: { width: 1410, height: Math.ceil(part.length / 2) * (H + 22), channels: 3, background: "#203040" } }).composite(layers).png().toBuffer());
    }
  }
}
