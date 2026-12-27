// Maneja un Edge o Chrome ya instalado, sin librerias: Node habla con el navegador por su puerto de depuracion.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../..', import.meta.url)), dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const PF = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
export const RUTAS = { edge: [...PF.map((d) => join(d, 'Microsoft/Edge/Application/msedge.exe')), '/usr/bin/microsoft-edge', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'], chrome: [...PF.map((d) => join(d, 'Google/Chrome/Application/chrome.exe')), '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] };
export const buscar = (cual = null) => (cual ? RUTAS[cual] : [...RUTAS.edge, ...RUTAS.chrome]).find((r) => existsSync(r)) ?? null;
export { dormir };

export async function crearServidor(puerto) {
  const p = spawn(process.execPath, [join(RAIZ, 'servidor.mjs')], { env: { ...process.env, PORT: String(puerto) }, stdio: ['ignore', 'pipe', 'inherit'] });
  const url = await new Promise((r, f) => { p.stdout.on('data', (d) => { const m = String(d).match(/http:\S+/); if (m) r(m[0]); }); p.on('exit', () => f(new Error('el servidor no partio'))); });
  return { url: `${url}/`, cerrar: () => new Promise((r) => { p.once('exit', r); p.kill(); }) };
}

export async function abrirNavegador(ruta = buscar()) {
  const perfil = mkdtempSync(join(tmpdir(), 'rally-')), hijo = spawn(ruta, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  const archivo = join(perfil, 'DevToolsActivePort'); for (let i = 0; i < 150 && !existsSync(archivo); i++) await dormir(100); await dormir(100);
  const [puerto, camino] = readFileSync(archivo, 'utf8').trim().split('\n'), ws = new WebSocket(`ws://127.0.0.1:${puerto}${camino}`); await new Promise((r, f) => { ws.onopen = r; ws.onerror = f; });
  let n = 0; const espera = new Map(), oyentes = new Set();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const [r, f] = espera.get(m.id) ?? []; espera.delete(m.id); if (m.error) f?.(new Error(m.error.message)); else r?.(m.result); } else for (const o of oyentes) o(m); };
  const enviar = (method, params = {}, sessionId) => new Promise((r, f) => { const id = ++n; espera.set(id, [r, f]); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  return {
    // Pagina nueva. antes: codigo que corre antes que el juego, para simular un mando o fallas.
    async pagina(url, { ancho = 1280, alto = 720, antes = '', movil = false, esperar = true } = {}) {
      const { targetId } = await enviar('Target.createTarget', { url: 'about:blank' }), { sessionId: s } = await enviar('Target.attachToTarget', { targetId, flatten: true }), cdp = (m, p) => enviar(m, p, s);
      const p = { errores: [], pedidos: [], cdp };
      oyentes.add((m) => {
        if (m.sessionId !== s) return; const q = m.params;
        if (m.method === 'Runtime.exceptionThrown') p.errores.push(q.exceptionDetails.exception?.description ?? q.exceptionDetails.text); if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(q.type)) p.errores.push(q.args.map((a) => a.value ?? a.description).join(' ')); if (m.method === 'Log.entryAdded' && q.entry.level === 'error') p.errores.push(`${q.entry.text} ${q.entry.url ?? ''}`); if (m.method === 'Network.requestWillBeSent') p.pedidos.push(q.request.url);
      });
      for (const d of ['Page', 'Runtime', 'Network', 'Log']) await cdp(`${d}.enable`);
      await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: 1, mobile: movil }); if (movil) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }); if (antes) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: antes });
      // Ejecuta una funcion en la pagina y devuelve su resultado
      p.en = async (f, ...args) => { const r = await cdp('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
      p.hasta = async (f, ms = 15000, ...args) => { const fin = Date.now() + ms; for (;;) { if (await p.en(f, ...args)) return true; if (Date.now() > fin) throw new Error(`no ocurrio en ${ms} ms: ${f}`); await dormir(40); } };
      const CODIGO = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Enter: 13, Escape: 27, Space: 32, Backspace: 8, Tab: 9 };
      const tecla = (type, code) => cdp('Input.dispatchKeyEvent', { type, code, key: code === 'Space' ? ' ' : code.replace(/^Key/, '').toLowerCase().replace(/^arrow(.)/, (_, c) => `Arrow${c.toUpperCase()}`).replace(/^(enter|escape|backspace|tab)$/, (x) => x[0].toUpperCase() + x.slice(1)), windowsVirtualKeyCode: CODIGO[code] ?? code.charCodeAt(3), ...(type === 'keyDown' && code === 'Enter' ? { text: '\r' } : {}) });
      p.baja = (c) => tecla('keyDown', c); p.sube = (c) => tecla('keyUp', c); p.pulsa = async (c) => { await p.baja(c); await dormir(40); await p.sube(c); await dormir(60); };
      p.boton = (texto) => p.en((x) => { const b = [...document.querySelectorAll('#panel button')].find((e) => e.offsetParent && e.textContent.startsWith(x)); if (!b) throw new Error(`no hay boton ${x}: ${document.querySelector('#panel').innerText}`); b.click(); }, texto);
      p.foto = async () => Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64');
      // Brillo medio y variacion de la imagen: una pantalla negra o lisa se detecta sola
      p.imagen = () => p.en(() => { const { juego } = rally, d = juego.renderer.domElement, c = document.createElement('canvas'); c.width = 96; c.height = 54; juego.renderer.render(juego.mundo.escena, juego.camara); const g = c.getContext('2d'); g.drawImage(d, 0, 0, 96, 54); const v = g.getImageData(0, 0, 96, 54).data; let s = 0, q = 0; const n = 96 * 54; for (let i = 0; i < n; i++) { const l = (v[i * 4] * 0.3 + v[i * 4 + 1] * 0.59 + v[i * 4 + 2] * 0.11); s += l; q += l * l; } return { brillo: s / n, varia: Math.sqrt(q / n - (s / n) ** 2) }; });
      p.ir = async (u = url) => { await cdp('Page.navigate', { url: u }); if (esperar) await p.hasta(() => typeof rally === 'object' && ['menu', 'falla'].includes(document.body?.dataset.estado) && !!rally.juego?.sesion, 25000); };
      p.cerrar = () => enviar('Target.closeTarget', { targetId }); await p.ir(); return p;
    },
    async cerrar() { try { await enviar('Browser.close'); } catch { hijo.kill(); } ws.close(); for (let i = 0; i < 20; i++) { try { rmSync(perfil, { recursive: true, force: true }); break; } catch { await dormir(150); } } },
  };
}
