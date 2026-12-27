// Servidor local minimo. Solo escucha en este computador.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg',
};
let puerto = Number(process.env.PORT) || 5173;
const ultimo = puerto + 10;

const servidor = createServer(async (req, res) => {
  try {
    let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (ruta === '/') ruta = '/index.html';
    const archivo = normalize(join(RAIZ, ruta));
    const tipo = TIPOS[extname(archivo).toLowerCase()];
    if (!archivo.startsWith(RAIZ) || archivo.includes(sep + '.') || !tipo) throw new Error('no permitido');
    const datos = await readFile(archivo);
    res.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-cache' });
    res.end(datos);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('No encontrado');
  }
});
servidor.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && puerto < ultimo) servidor.listen(++puerto, '127.0.0.1');
  else { console.error(e.message); process.exit(1); }
});
servidor.on('listening', () => {
  const url = `http://localhost:${puerto}`;
  console.log(`Rally listo en ${url}`);
  if (process.argv.includes('--abrir') && process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
  }
});
servidor.listen(puerto, '127.0.0.1');
