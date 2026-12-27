// Pantalla para dibujar tramos propios, generarlos al azar y compartirlos como texto.
import { t } from './idioma.js';
import { generarPuntos } from './tramos.js';
import { codificarTramo, crearTramoPropio, decodificarTramo, limpiarTrazo, MUNDO_PROPIO, revisarTrazado } from './trazado.js';

export const SUPERFICIE = [['ripio', 'Ripio'], ['asfalto', 'Asfalto'], ['barro', 'Barro'], ['arena', 'Arena'], ['nieve', 'Nieve'], ['hielo', 'Hielo']], PAISAJE = [['pasto', 'Campo'], ['desierto', 'Desierto'], ['nevado', 'Nieve']];

export function crearEditor({ menu, almacen, propios, volver, correr, borrar }) {
  const d = { nombre: t('Mi tramo'), puntos: [], superficie: 'ripio', paisaje: 'pasto', lomas: 2, baches: 6 }, L = 560, lienzo = document.createElement('canvas'), g = lienzo.getContext('2d'); lienzo.width = lienzo.height = L; lienzo.className = 'dibujo'; lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', t('Mapa para dibujar el tramo'));
  let trazo = null, error = null; const e = L / MUNDO_PROPIO, px = (x) => L / 2 - x * e, pz = (z) => L / 2 - z * e; // igual que el mapa del juego
  function pintar() {
    g.fillStyle = '#2c3a24'; g.fillRect(0, 0, L, L); g.strokeStyle = 'rgba(244,241,232,.12)'; g.lineWidth = 1; for (let i = 1; i < 10; i++) for (const v of [0, 1]) { g.beginPath(); g.moveTo(v ? 0 : (i * L) / 10, v ? (i * L) / 10 : 0); g.lineTo(v ? L : (i * L) / 10, v ? (i * L) / 10 : L); g.stroke(); }
    g.setLineDash([6, 6]); g.strokeStyle = 'rgba(244,241,232,.4)'; g.strokeRect(60 * e, 60 * e, L - 120 * e, L - 120 * e); g.setLineDash([]); const p = trazo ?? d.puntos; if (p.length < 2) return;
    g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[12, '#15181c'], [6, error && !trazo ? '#ff7a5c' : '#f4f1e8']]) { g.beginPath(); if (trazo) p.forEach(([x, z]) => g.lineTo(px(x), pz(z))); else { const M = (i) => { const a = p[i % p.length], b = p[(i + 1) % p.length]; return [px((a[0] + b[0]) / 2), pz((a[1] + b[1]) / 2)]; }; g.moveTo(...M(0)); for (let i = 1; i <= p.length; i++) { const q = p[i % p.length]; g.quadraticCurveTo(px(q[0]), pz(q[1]), ...M(i)); } g.closePath(); } g.lineWidth = w; g.strokeStyle = c; g.stroke(); } g.fillStyle = '#ffc91f'; g.beginPath(); g.arc(px(p[0][0]), pz(p[0][1]), 8, 0, 7); g.fill();
  }
  const largo = () => d.puntos.reduce((s, a, i) => { const b = d.puntos[(i + 1) % d.puntos.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);
  const revisar = () => { error = revisarTrazado(d.puntos); menu.decir(error ? t(error) : t('Tramo de {k} km listo para correr.', { k: (largo() / 1000).toFixed(1) })); pintar(); };
  const punto = (ev) => { const r = lienzo.getBoundingClientRect(); return [-(((ev.clientX - r.left) / r.width) * L - L / 2) / e, -(((ev.clientY - r.top) / r.height) * L - L / 2) / e]; };
  lienzo.addEventListener('pointerdown', (ev) => { ev.preventDefault(); lienzo.setPointerCapture?.(ev.pointerId); trazo = [punto(ev)]; pintar(); }); lienzo.addEventListener('pointermove', (ev) => { if (trazo) { trazo.push(punto(ev)); pintar(); } });
  lienzo.addEventListener('pointerup', () => { if (!trazo) return; d.puntos = limpiarTrazo(trazo); trazo = null; revisar(); });
  const azar = () => { for (let i = 0; i < 200; i++) { const p = generarPuntos({ semilla: Math.floor(Math.random() * 1e6), radio: 190 + Math.random() * 130, onda: [0.2, 0.12] }).map((a) => a.map((v) => Math.round(v * 10) / 10)); if (!revisarTrazado(p)) { d.puntos = p; break; } } revisar(); };
  const armar = () => crearTramoPropio(d), guardar = () => { if ((error = revisarTrazado(d.puntos))) { revisar(); return null; } const x = armar(); almacen.guardar('tramos', [x, ...propios().filter((y) => y.id !== x.id)].slice(0, 20)); return x; };

  function mostrar() {
    const l = propios(); let caja;
    menu.mostrar({ id: 'editor', titulo: t('Dibujar un tramo'), ancho: true, volver, otra: mostrar, texto: d.puntos.length ? ' ' : t('Dibuja un circuito cerrado sin levantar el botón. El punto amarillo es la largada.'), items: [
      { nodo: lienzo }, { boton: t('Crear uno al azar'), fn: azar }, { campo: t('Nombre'), valor: d.nombre, fn: (v) => { d.nombre = v; } }, { opcion: t('Superficie'), valor: d.superficie, opciones: SUPERFICIE.map(([k, v]) => [k, t(v)]), fn: (v) => { d.superficie = v; } }, { opcion: t('Paisaje'), valor: d.paisaje, opciones: PAISAJE.map(([k, v]) => [k, t(v)]), fn: (v) => { d.paisaje = v; } },
      { rango: t('Lomas'), min: 0, max: 8, paso: 1, valor: d.lomas, ver: String, fn: (v) => { d.lomas = v; } }, { rango: t('Baches'), min: 0, max: 30, paso: 2, valor: d.baches, ver: String, fn: (v) => { d.baches = v; } }, { boton: t('Guardar y correr'), principal: true, fn: () => { const x = guardar(); if (x) correr(x); } },
      { grupo: t('Compartir') }, { area: t('Código del tramo'), usar: (c) => { caja = c; } }, { botones: [{ boton: t('Crear código'), fn: () => { if (revisarTrazado(d.puntos)) revisar(); else { caja.value = codificarTramo(armar()); caja.select(); } } }, { boton: t('Abrir código'), fn: () => { const x = decodificarTramo(caja.value); if (!x) { menu.decir(t('Ese código no es válido.')); return; } abrir(x); } }] },
      ...(l.length ? [{ grupo: t('Tus tramos') }, ...l.map((x) => ({ botones: [{ boton: x.nombre, fn: () => abrir(x) }, { boton: t('Correr'), fn: () => correr(x) }, { boton: t('Borrar'), fn: () => { borrar(x); mostrar(); } }] }))] : []),
    ] }); if (d.puntos.length) revisar(); else pintar();
  }
  const abrir = (x) => { Object.assign(d, { nombre: x.nombre, puntos: x.puntos, superficie: x.superficie[0][1], paisaje: x.paisaje, lomas: x.lomas, baches: x.baches }); mostrar(); };
  mostrar(); return { datos: d, azar, revisar };
}
