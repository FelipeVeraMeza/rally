// Panel que muestra lo que calcula el simulador. En cada rueda: el circulo es el agarre disponible
// (crece con el peso) y el punto, la fuerza que esta haciendo. Punto en el borde = al limite.
import { t } from './idioma.js';

let paleta = { bien: '#8fe388', medio: '#ffc91f', mal: '#ff7a5c' };
const COLOR = (u) => (u > 0.97 ? paleta.mal : u > 0.75 ? paleta.medio : paleta.bien);

export function crearTelemetria(lienzo) {
  const g = lienzo.getContext('2d'), W = lienzo.width, H = lienzo.height, LETRA = '"Bahnschrift", "Arial Narrow", sans-serif';
  const texto = (t, x, y, tam = 22, al = 'left', c = '#f4f1e8') => { g.fillStyle = c; g.font = `600 ${tam}px ${LETRA}`; g.textAlign = al; g.fillText(t, x, y); };
  const barra = (x, y, alto, v, c, nombre) => {
    g.fillStyle = 'rgba(244,241,232,.16)'; g.fillRect(x, y, 24, alto); g.fillStyle = c; g.fillRect(x, y + alto * (1 - v), 24, alto * v); texto(nombre, x + 12, y + alto + 26, 19, 'center');
  };
  return (auto, control, colores = paleta) => {
    paleta = colores;
    g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(21,24,28,.72)'; g.beginPath(); g.roundRect(0, 0, W, H, 14); g.fill();
    const refe = auto.ficha.masa * 9.81 / 4;
    auto.ruedas.forEach((r, i) => {
      const x = i % 2 ? 252 : 92, y = i < 2 ? 82 : 262, radio = 46 * Math.sqrt(Math.min(r.carga / refe, 2.2));
      g.lineWidth = 4; g.strokeStyle = r.toca ? COLOR(r.uso) : 'rgba(244,241,232,.3)'; g.beginPath(); g.arc(x, y, Math.max(radio, 5), 0, 7); g.stroke();
      if (r.carga > 1) {
        const k = radio / (r.mu * r.carga), px = x - r.fy * k, py = y - r.fx * k;
        g.beginPath(); g.moveTo(x, y); g.lineTo(px, py); g.stroke(); g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(px, py, 8, 0, 7); g.fill();
      }
      texto(r.toca ? `${Math.round(r.carga / 9.81)} kg` : t('en el aire'), x, y + 88, 21, 'center');
      // Recorrido de la suspension: centro = altura normal, hacia arriba = comprimida
      const bx = i % 2 ? 326 : 12, s = Math.max(-1, Math.min(1, r.sus / 0.15));
      g.fillStyle = 'rgba(244,241,232,.16)'; g.fillRect(bx, y - 52, 10, 104); g.fillStyle = Math.abs(s) > 0.8 ? '#ff7a5c' : '#f4f1e8'; g.fillRect(bx, y - s * 52, 10, s * 52 || 2);
    });
    // Fuerzas G que siente el piloto
    const cx = 430, cy = 92, R = 62;
    g.strokeStyle = 'rgba(244,241,232,.35)'; g.lineWidth = 2; for (const k of [0.5, 1]) { g.beginPath(); g.arc(cx, cy, R * k, 0, 7); g.stroke(); }
    const gx = Math.max(-1.2, Math.min(1.2, auto.gLat)), gy = Math.max(-1.2, Math.min(1.2, auto.gLong));
    g.fillStyle = '#ffc91f'; g.beginPath(); g.arc(cx + gx * R, cy - gy * R, 9, 0, 7); g.fill();
    texto(`${Math.hypot(auto.gLat, auto.gLong).toFixed(2)} g`, cx, 188, 24, 'center');
    barra(356, 212, 92, control.gas, paleta.bien, t('gas')); barra(418, 212, 92, control.freno, paleta.mal, t('freno')); barra(480, 212, 92, auto.motor.turbo, '#7db4ff', 'turbo');
  };
}
