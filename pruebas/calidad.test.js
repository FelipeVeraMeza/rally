// Reglas que el proyecto cumple siempre: seguridad, privacidad, idioma, orden del codigo y peso.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { request } from 'node:http';
import { fileURLToPath } from 'node:url';
import { LECCIONES } from '../src/escuela.js';
import { nombreTecla, NOMBRES } from '../src/entrada.js';
import { elegirIdioma, t } from '../src/idioma.js';
import { IGUALES, INGLES } from '../src/ingles.js';
import { LOGROS } from '../src/logros.js';
import { TEXTOS } from '../src/pantallas.js';
import { crearPista } from '../src/pista.js';
import { TRABAJOS } from '../src/rally.js';
import { crearSesion } from '../src/sesion.js';
import { TRAMOS_BASE } from '../src/tramos.js';
import { TECLAS, validarAjustes } from '../src/ajustes.js';
import { SUPERFICIE, PAISAJE } from '../src/editor.js';

const RAIZ = new URL('../', import.meta.url), leer = (f) => readFileSync(new URL(f, RAIZ), 'utf8'), MODULOS = readdirSync(new URL('src/', RAIZ)).filter((f) => f.endsWith('.js')), codigo = Object.fromEntries(MODULOS.map((f) => [f, leer(`src/${f}`)]));
const importa = (f) => [...codigo[f].matchAll(/from '([^']+)'/g)].map((m) => m[1]);

const PUERTO = 5391, srv = spawn(process.execPath, [fileURLToPath(new URL('servidor.mjs', RAIZ))], { env: { ...process.env, PORT: String(PUERTO) }, stdio: ['ignore', 'pipe', 'inherit'] }); after(() => srv.kill()); const url = await new Promise((r) => srv.stdout.on('data', (d) => { const m = String(d).match(/:(\d+)/); if (m) r(+m[1]); }));
const pedir = (path, { method = 'GET', host = `localhost:${url}` } = {}) => new Promise((r, f) => { const q = request({ host: '127.0.0.1', port: url, path, method, headers: { host } }, (x) => { let n = 0; x.on('data', (d) => { n += d.length; }); x.on('end', () => r({ codigo: x.statusCode, tipo: x.headers['content-type'], cabeceras: x.headers, bytes: n })); }); q.on('error', f); q.end(); });

test('Q01 el servidor local solo entrega archivos del juego', async () => { assert.equal((await pedir('/')).codigo, 200); assert.match((await pedir('/src/main.js')).tipo, /javascript/); for (const r of ['/../package.json', '/%2e%2e/%2e%2e/Windows/win.ini', '/..%5c..%5cWindows%5cwin.ini', '/.git/config', '/.gitignore', '/package.json', '/jugar.bat', '/README.md', '/%00', '/noexiste.js']) assert.equal((await pedir(r)).codigo, 404, r); });
test('Q02 el servidor local solo atiende a este computador y solo lecturas', async () => { assert.equal((await pedir('/', { host: 'sitio-ajeno.com' })).codigo, 404); assert.equal((await pedir('/', { method: 'POST' })).codigo, 405); assert.match(leer('servidor.mjs'), /listen\(puerto, '127\.0\.0\.1'\)/); const c = (await pedir('/')).cabeceras; assert.equal(c['x-content-type-options'], 'nosniff'); assert.equal(c['referrer-policy'], 'no-referrer'); });
test('Q03 la pagina bloquea codigo ajeno y codigo escrito dentro del HTML', () => { const h = leer('index.html'), csp = h.match(/Content-Security-Policy" content="([^"]+)/)[1]; assert.match(csp, /default-src 'self'/); assert.match(csp, /object-src 'none'/); assert.ok(!/unsafe|\*|https?:/.test(csp)); assert.ok(!/<script(?![^>]*src=)[^>]*>\s*\S/.test(h)); assert.ok(!/ (style|on\w+)=/.test(h)); });
test('Q04 el juego no contacta ningun sitio externo', () => { for (const [f, c] of Object.entries({ ...codigo, 'index.html': leer('index.html'), 'sw.js': leer('sw.js'), 'estilo.css': leer('src/estilo.css') })) { assert.ok(!/https?:\/\//.test(c), f); assert.ok(!/XMLHttpRequest|sendBeacon|EventSource|new WebSocket/.test(c), f); } });
test('Q05 no hay datos personales ni claves en el proyecto', () => { for (const f of [...MODULOS.map((m) => `src/${m}`), 'README.md', 'REQUISITOS.md', 'index.html', 'package.json', 'servidor.mjs', 'jugar.bat', 'sw.js']) assert.ok(!/[\w.+-]+@[\w-]+\.(com|cl|net)|C:\\Users|api[_-]?key|password|ghp_|sk-[a-z]/i.test(leer(f)), f); });
test('Q06 el texto del jugador nunca se interpreta como codigo', () => { for (const [f, c] of Object.entries(codigo)) assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/.test(c), f); });
test('Q07 no depende de librerias que haya que instalar', () => { const p = JSON.parse(leer('package.json')); assert.ok(!p.dependencies && !p.devDependencies); for (const f of MODULOS) for (const i of importa(f)) assert.ok(i.startsWith('./') || i === '../lib/three.module.js', `${f}: ${i}`); });
test('Q08 no hay modulos que se importen en circulo', () => { const ver = (f, camino) => { assert.ok(!camino.includes(f), [...camino, f].join(' > ')); for (const i of importa(f)) if (i.startsWith('./')) ver(i.slice(2), [...camino, f]); }; ver('main.js', []); });
test('Q09 cada modulo dice para que sirve y ninguno pasa de 420 lineas', () => { for (const [f, c] of Object.entries(codigo)) { assert.ok(c.split('\n').length <= 420, `${f} ${c.split('\n').length}`); if (!['util.js'].includes(f)) assert.match(c, /^\/\/ .{15,}/, f); } });
test('Q10 las reglas y la fisica no dependen de la pantalla', () => { for (const f of ['simulador', 'pista', 'tramos', 'superficies', 'ficha', 'mandos', 'piloto', 'decorado', 'carrera', 'sesion', 'copiloto', 'grabacion', 'rally', 'logros', 'escuela', 'trazado', 'clima', 'marcas', 'ajustes']) assert.ok(!/\bdocument\b|\bwindow\b|localStorage/.test(codigo[`${f}.js`]), f); });
test('Q11 todos los textos estan en español e ingles', () => {
  const s = new Set([...TEXTOS, ...LOGROS.flatMap((l) => [l.nombre, l.texto]), ...LECCIONES.flatMap((l) => [l.nombre, l.texto]), ...Object.values(TRABAJOS).map((q) => q.nombre), ...Object.values(TECLAS).flat().map(nombreTecla), ...Object.values(NOMBRES).flatMap((n) => [n.titulo, ...(n.botones ?? [])]), ...[...SUPERFICIE, ...PAISAJE].map((x) => x[1]), 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'cincuenta', 'cien', 'ciento cincuenta', 'doscientos', 'Usaste {n} metros. Frena más fuerte desde el principio.']);
  for (const c of Object.values(codigo)) for (const m of c.matchAll(/\bt\(\s*(?:[^'()]*(?:\([^()]*\))?[^'()]*\? )?'((?:[^'\\]|\\.)*)'(?: : '((?:[^'\\]|\\.)*)')?/g)) { s.add(m[1]); if (m[2]) s.add(m[2]); } for (const m of (codigo['escuela.js'] + codigo['trazado.js']).matchAll(/'([A-ZÁÉ][^'{]{9,}\.)'/g)) s.add(m[1]);
  const corto = (x) => x.length < 3 || /^(L|R)[123TB]$|^[A-Z]$|^(View|Menu|Create|Options|Share|Xbox)$/.test(x), faltan = [...s].filter((x) => !(x in INGLES) && !IGUALES.includes(x) && !corto(x)); assert.deepEqual(faltan, []); for (const [k, v] of Object.entries(INGLES)) { assert.ok(v.length, k); assert.deepEqual([...k.matchAll(/\{\w+\}/g)].map(String).sort(), [...v.matchAll(/\{\w+\}/g)].map(String).sort(), k); }
  elegirIdioma('en'); assert.equal(t('Largar'), 'Start'); assert.equal(elegirIdioma('auto', 'es-CL'), 'es'); assert.equal(elegirIdioma('auto', 'de'), 'en'); elegirIdioma('es'); assert.equal(t('Llevas {tiempo}.', { tiempo: '1' }), 'Llevas 1.');
});
test('Q12 la copia para jugar sin internet incluye todos los archivos', () => { const c = leer('sw.js'); for (const f of MODULOS) assert.ok(c.includes(`'${f.slice(0, -3)}'`), f); for (const f of ['src/estilo.css', 'lib/three.module.js', 'lib/three.core.js', 'index.html', 'icono.svg', 'manifiesto.webmanifest']) assert.ok(c.includes(f), f); });
test('Q13 el juego completo pesa menos de 3 MB', () => { let n = 0; for (const f of [...MODULOS.map((m) => `src/${m}`), 'src/estilo.css', 'index.html', 'icono.svg', 'lib/three.module.js', 'lib/three.core.js']) n += statSync(new URL(f, RAIZ)).size; console.log(`peso: ${(n / 1e6).toFixed(2)} MB`); assert.ok(n < 3e6, `${n}`); });
test('Q14 los textos tienen contraste suficiente', () => {
  const css = leer('src/estilo.css'), v = (k) => css.match(new RegExp(`--${k}: (#\\w{6})`))[1], luz = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }, razon = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [a, b] of [[v('papel'), v('tinta')], [v('tinta'), v('senal')], [v('senal'), v('tinta')], [v('mal'), v('tinta')], [v('bien'), v('tinta')], ['#ffffff', '#b8290f']]) assert.ok(razon(a, b) >= 4.5, `${a} ${b} ${razon(a, b)}`);
});
test('Q15 ninguna letra es menor a 13 pixeles', () => { for (const m of leer('src/estilo.css').matchAll(/font-size: (\d+)px/g)) assert.ok(+m[1] >= 13, m[0]); });
test('Q16 las rutas son relativas, asi funciona en cualquier carpeta', () => { for (const f of ['index.html', 'manifiesto.webmanifest', 'sw.js']) assert.ok(!/(href|src|url|start_url|scope)["']?\s*[=:]\s*["']\//.test(leer(f)), f); assert.ok(existsSync(new URL('.nojekyll', RAIZ))); });
test('Q17 se puede instalar como aplicacion', () => { const m = JSON.parse(leer('manifiesto.webmanifest')); assert.ok(m.name && m.start_url && m.display && m.icons.length); assert.ok(existsSync(new URL(m.icons[0].src, RAIZ))); });
test('Q18 la misma partida da exactamente el mismo resultado', () => { const correr = () => { const s = crearSesion(TRAMOS_BASE[0]), op = validarAjustes(null); s.largar(); for (let i = 0; i < 900; i++) s.avanzar(1 / 60, { gas: 1, freno: 0, giro: Math.sin(i / 40) * 0.6, mano: i % 200 > 180 }, op); return [s.auto.px, s.auto.pz, s.auto.motor.rpm, s.carrera.tiempo]; }; assert.deepEqual(correr(), correr()); });
test('Q19 preparar cualquier tramo toma menos de 3 segundos', () => { for (const d of TRAMOS_BASE) { let mejor = Infinity; for (let i = 0; i < 2; i++) { const a = performance.now(); crearPista(d); mejor = Math.min(mejor, performance.now() - a); } assert.ok(mejor < 3000, `${d.id} ${mejor}`); } });
test('Q20 los archivos usan el mismo formato de texto', () => { for (const f of [...MODULOS.map((m) => `src/${m}`), 'index.html', 'README.md', 'REQUISITOS.md']) { const c = leer(f); assert.ok(!c.startsWith('\uFEFF') && !c.includes('\uFFFD'), f); assert.ok(c.endsWith('\n'), f); } assert.match(leer('.gitattributes'), /eol=lf/); });
test('Q21 la licencia de la libreria usada esta incluida y se menciona', () => { assert.match(leer('lib/LICENSE-three.txt'), /MIT/i); assert.match(leer('README.md'), /Three\.js/); });
test('Q22 el lanzador de Windows avisa si falta Node', () => { const b = leer('jugar.bat'); assert.match(b, /where node/); assert.match(b, /nodejs\.org/); });
test('Q23 el README explica como jugar, probar y donde esta cada cosa', () => { const r = leer('README.md'); for (const x of ['github.io', 'jugar.bat', 'npm test', 'npm run navegador', 'src/simulador.js', 'REQUISITOS.md']) assert.ok(r.includes(x), x); });
