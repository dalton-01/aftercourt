import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { createIntake } from './intake.js';
const dev = process.argv.includes('--dev');
const intake = createIntake({ dbPath: process.env.INTAKE_DB_PATH, token: process.env.INTAKE_STAFF_TOKEN, origin: process.env.PUBLIC_ORIGIN });
const vite = dev ? await (await import('vite')).createServer({ server: { middlewareMode: true, hmr: process.env.LOCAL_DEMO === '1' ? false : undefined }, appType: 'spa' }) : null;
const root = resolve('dist');
const server = createServer(async (req, res) => {
  if (await intake.handler(req, res)) return;
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (vite) return vite.middlewares(req, res);
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return; }
  let path; try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400); res.end(); return; }
  const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
  if (!file.startsWith(root + '/') || path.split('/').some(part => part.startsWith('.'))) { res.writeHead(404); res.end(); return; }
  try {
    if (!statSync(file).isFile()) throw new Error();
    res.setHeader('Content-Type', ({ '.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg' })[extname(file)] || 'application/octet-stream');
    if (req.method === 'HEAD') res.end(); else createReadStream(file).pipe(res);
  } catch { res.writeHead(404); res.end('Not found'); }
});
server.requestTimeout = 15000;
server.headersTimeout = 10000;
server.listen(Number(process.env.PORT || 3000), process.env.HOST || '0.0.0.0');
