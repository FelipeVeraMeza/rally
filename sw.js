// Permite jugar sin internet despues de la primera visita. Con internet siempre usa la version nueva.
const CAJA = 'rally-4';
const ARCHIVOS = ['./', 'index.html', 'icono.svg', 'manifiesto.webmanifest', 'src/estilo.css', 'lib/three.core.js', 'lib/three.module.js',
  ...['ajustes', 'almacen', 'arranque', 'auto3d', 'bosque', 'camaras', 'camino', 'carrera', 'cielo', 'clima', 'copiloto', 'decorado', 'editor', 'efectos', 'entrada', 'escuela', 'ficha', 'grabacion', 'grafico', 'hud', 'idioma', 'ingles', 'juego', 'logros', 'main', 'mandos', 'marcas', 'menu', 'mundo', 'pantallas', 'piloto', 'pista', 'rally', 'sesion', 'simulador', 'sonido', 'superficies', 'tactil', 'telemetria', 'terreno', 'texturas', 'tramos', 'trazado', 'unir', 'util', 'vibracion'].map((f) => `src/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CAJA).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('rally-') && k !== CAJA).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then((c) => c.put(e.request, copia))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r ?? Response.error())));
});
