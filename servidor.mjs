// Servidor local minimo. Solo escucha en este computador y solo entrega los archivos del juego.
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = await realpath(fileURLToPath(new URL('.', import.meta.url)));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let puerto = Number(process.env.PORT) || 5173; const ultimo = puerto + 10;

const servidor = createServer(async (req, res) => {
  const seguro = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'same-origin' };
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { ...seguro, Allow: 'GET, HEAD' }); res.end(); return; }
    // Una pagina ajena no puede hablar con este servidor aunque apunte su dominio a este computador
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')) throw new Error('no permitido');
    let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (ruta.endsWith('/')) ruta += 'index.html';
    const archivo = normalize(join(RAIZ, ruta)), tipo = TIPOS[extname(archivo).toLowerCase()];
    if (!archivo.startsWith(RAIZ + (RAIZ.endsWith(sep) ? '' : sep)) || archivo.slice(RAIZ.length).includes(`${sep}.`) || !tipo) throw new Error('no permitido');
    if (!(await realpath(archivo)).startsWith(RAIZ)) throw new Error('no permitido');
    const datos = await readFile(archivo); res.writeHead(200, { ...seguro, 'Content-Type': tipo, 'Content-Length': datos.length, 'Cache-Control': 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : datos);
  } catch { res.writeHead(404, { ...seguro, 'Content-Type': 'text/plain; charset=utf-8' }); res.end('No encontrado'); }
});
servidor.on('error', (e) => { if (e.code === 'EADDRINUSE' && puerto < ultimo) servidor.listen(++puerto, '127.0.0.1'); else { console.error(e.message); process.exit(1); } });
servidor.on('listening', () => {
  const url = `http://localhost:${puerto}`; console.log(`Rally listo en ${url}`);
  if (process.argv.includes('--abrir') && process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
});
servidor.listen(puerto, '127.0.0.1');
