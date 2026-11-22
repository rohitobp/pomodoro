// Servidor mínimo (sin dependencias) para servir la web ya compilada (dist/)
// y guardar el historial en datos/historial.json.
//   npm run build   → genera dist/
//   node server.js  → http://localhost:3000
// Si subes dist/ a un hosting estático también funciona; el historial se
// guarda entonces en el navegador (y se puede exportar/importar en JSON).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const URL_ = `http://localhost:${PORT}`;
const DIST = path.join(ROOT, 'dist');
const DATA_DIR = path.join(ROOT, 'datos');
const DATA = path.join(DATA_DIR, 'historial.json');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.flac': 'audio/flac',
};

function send(res, code, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

function serveFile(req, res, rel) {
  let file = path.join(DIST, path.normalize(rel).replace(/^[\\/]+/, ''));
  if (!file.startsWith(DIST + path.sep)) return send(res, 403, 'Prohibido');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      if (path.extname(file)) return send(res, 404, 'No encontrado');
      file = path.join(DIST, 'index.html');
      try { st = fs.statSync(file); } catch { return send(res, 500, 'Falta dist/. Ejecuta: npm run build'); }
    }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (range && type.startsWith('audio')) {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, URL_).pathname); } catch { return send(res, 400, 'URL inválida'); }

  if (pathname.endsWith('/api/historial')) {
    if (req.method === 'GET') {
      let body = '{}';
      try { body = fs.readFileSync(DATA, 'utf8'); } catch { /* aún no hay historial */ }
      return send(res, 200, body, TYPES['.json']);
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 5e6) req.destroy(); });
      req.on('end', () => {
        try {
          const obj = JSON.parse(body);
          if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('formato');
          fs.mkdirSync(DATA_DIR, { recursive: true });
          fs.writeFileSync(DATA + '.tmp', JSON.stringify(obj, null, 2), 'utf8');
          fs.renameSync(DATA + '.tmp', DATA);
          send(res, 200, '{"ok":true}', TYPES['.json']);
        } catch (e) {
          send(res, 400, JSON.stringify({ ok: false, error: e.message }), TYPES['.json']);
        }
      });
      return;
    }
    return send(res, 405, 'Método no permitido');
  }

  serveFile(req, res, pathname === '/' ? 'index.html' : pathname);
});

function openBrowser() {
  if (!process.argv.includes('--abrir')) return;
  const cmd = process.platform === 'win32' ? `start "" "${URL_}"` : process.platform === 'darwin' ? `open "${URL_}"` : `xdg-open "${URL_}"`;
  exec(cmd);
}

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') { console.log(`El puerto ${PORT} ya está en uso. Abre ${URL_}`); openBrowser(); }
  else console.error(e);
});

server.listen(PORT, HOST, () => {
  console.log(`\n  🍅  Pomodoro de Tokio → ${URL_}\n  Historial: ${DATA}\n`);
  openBrowser();
});
