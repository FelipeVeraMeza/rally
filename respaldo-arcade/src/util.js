export const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
export const mezclar = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Diferencia de angulos llevada a [-PI, PI].
export const angulo = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x, z) {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function ruido(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  return mezclar(mezclar(hash(xi, zi), hash(xi + 1, zi), u), mezclar(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
// Ruido en varias capas, resultado en [0, 1].
export function relieve(x, z, capas = 4) {
  let suma = 0, amp = 0.5, total = 0;
  for (let i = 0; i < capas; i++) {
    suma += ruido(x, z) * amp; total += amp;
    amp *= 0.5; x = x * 2.03 + 17.1; z = z * 2.03 + 9.7;
  }
  return suma / total;
}

export function formatoTiempo(s) {
  if (s == null || !isFinite(s)) return '--:--.--';
  const c = Math.round(s * 100);
  const m = Math.floor(c / 6000);
  return `${m}:${String(Math.floor(c / 100) % 60).padStart(2, '0')}.${String(c % 100).padStart(2, '0')}`;
}
