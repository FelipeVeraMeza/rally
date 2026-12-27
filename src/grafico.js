// Grafico de dos vueltas: velocidad arriba y diferencia de tiempo abajo, por metro de recorrido.
import { comparar } from './grabacion.js';
import { t } from './idioma.js';

export function graficoComparacion(a, b) {
  const c = document.createElement('canvas'), W = 940, H = 640, g = c.getContext('2d'), M = { i: 80, d: 20 }, letra = (n) => { g.font = `600 ${n}px "Bahnschrift", "Arial Narrow", sans-serif`; };
  c.width = W; c.height = H; c.className = 'grafico'; c.setAttribute('role', 'img'); const datos = comparar(a, b ?? a), fin = datos.at(-1)?.metro || 1, x = (m) => M.i + (m / fin) * (W - M.i - M.d), top = Math.max(30, ...datos.map((q) => Math.max(q.a, q.b))) * 3.6 * 1.05, yv = (v) => 400 - (v * 3.6 / top) * 340;
  g.lineWidth = 1; g.strokeStyle = 'rgba(244,241,232,.16)'; g.fillStyle = 'rgba(244,241,232,.75)'; letra(22); g.textAlign = 'right';
  for (let v = 0; v <= top; v += 40) { g.beginPath(); g.moveTo(M.i, yv(v / 3.6)); g.lineTo(W - M.d, yv(v / 3.6)); g.stroke(); g.fillText(v, M.i - 10, yv(v / 3.6) + 8); }
  g.textAlign = 'left'; g.fillText('km/h', M.i, 34); g.textAlign = 'center'; for (let m = 0; m <= fin; m += fin > 3000 ? 1000 : 500) g.fillText(`${m} m`, Math.min(W - 50, x(m) + (m ? 0 : 20)), H - 8);
  const linea = (k, color, ancho) => { g.beginPath(); datos.forEach((q, i) => (i ? g.lineTo(x(q.metro), yv(q[k])) : g.moveTo(x(q.metro), yv(q[k])))); g.strokeStyle = color; g.lineWidth = ancho; g.stroke(); };
  if (b) linea('b', '#8fb8ff', 3); linea('a', '#ffc91f', 4);
  g.textAlign = 'right'; letra(24); g.fillStyle = '#ffc91f'; g.fillText(t('Esta vuelta'), W - M.d, 34); if (b) { g.fillStyle = '#8fb8ff'; g.fillText(t('Récord'), W - M.d - 150, 34); }
  if (b) {
    const tope = Math.max(0.5, ...datos.map((q) => Math.abs(q.dif))), yd = (d) => 525 + (d / tope) * 75; g.strokeStyle = 'rgba(244,241,232,.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(M.i, yd(0)); g.lineTo(W - M.d, yd(0)); g.stroke();
    g.beginPath(); datos.forEach((q, i) => (i ? g.lineTo(x(q.metro), yd(q.dif)) : g.moveTo(x(q.metro), yd(q.dif)))); g.strokeStyle = '#f4f1e8'; g.lineWidth = 3; g.stroke(); g.fillStyle = 'rgba(244,241,232,.75)'; letra(22); g.textAlign = 'left'; g.fillText(t('Diferencia de tiempo: arriba vas más rápido'), M.i, 442); g.textAlign = 'right'; g.fillText(`−${tope.toFixed(1)} s`, M.i - 8, yd(-tope) + 8); g.fillText(`+${tope.toFixed(1)} s`, M.i - 8, yd(tope) + 8);
  }
  c.setAttribute('aria-label', b ? t('Velocidad de dos vueltas y diferencia final de {s} segundos', { s: datos.at(-1).dif.toFixed(2) }) : t('Velocidad de la vuelta')); return c;
}
