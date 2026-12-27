// Graba la vuelta 10 veces por segundo. De ahi salen el fantasma, la repeticion, la comparacion y el archivo CSV.
import { limitar } from './util.js';

export const CAMPOS = ['x', 'y', 'z', 'qx', 'qy', 'qz', 'qw', 'volante', 'rapidez', 'gas', 'freno', 'marcha', 'rpm', 'avance'];
const ESCALA = [30, 60, 30, 32000, 32000, 32000, 32000, 20000, 300, 30000, 30000, 1000, 4, 4], N = CAMPOS.length; // para guardar en 16 bits
export const PASO = 0.1;

export function crearGrabador(maximo = 1200) {
  const g = { paso: PASO, n: 0, datos: [] }; let sig = 0;
  return {
    grabacion: g,
    reiniciar() { g.n = 0; g.datos.length = 0; sig = 0; },
    anotar(t, auto, control, avance) {
      if (t < sig || t > maximo) return;
      // Guarda en instantes exactos aunque los cuadros no calcen.
      while (sig <= t) { g.datos.push(auto.px, auto.py, auto.pz, ...auto.q, auto.volante, auto.rapidez, control.gas, control.freno, auto.marcha, auto.motor.rpm, avance); g.n++; sig = g.n * PASO; }
    },
  };
}

// Estado en un instante cualquiera: posicion con curva suave y rotacion interpolada.
export function interpolar(g, t, o = {}) {
  const f = limitar(t / g.paso, 0, g.n - 1.000001), i = Math.max(0, Math.floor(f)), u = f - i, D = g.datos, en = (k, c) => D[limitar(k, 0, g.n - 1) * N + c];
  for (let c = 0; c < N; c++) {
    const b = en(i, c), d = en(i + 1, c);
    if (c < 3) { const a = en(i - 1, c), e = en(i + 2, c); o[CAMPOS[c]] = b + 0.5 * u * (d - a + u * (2 * a - 5 * b + 4 * d - e + u * (3 * (b - d) + e - a))); } else o[CAMPOS[c]] = c === 11 ? b : b + (d - b) * u;
  }
  const s = o.qx ** 2 >= 0 && en(i, 3) * en(i + 1, 3) + en(i, 4) * en(i + 1, 4) + en(i, 5) * en(i + 1, 5) + en(i, 6) * en(i + 1, 6) < 0 ? -1 : 1;
  const q = [3, 4, 5, 6].map((c) => en(i, c) * (1 - u) + s * en(i + 1, c) * u), m = 1 / (Math.hypot(...q) || 1); o.q = q.map((v) => v * m);
  return o;
}
export const duracion = (g) => (g.n - 1) * g.paso;

// En que instante paso por cierto metro del recorrido.
export function tiempoEn(g, avance) {
  let a = 0, b = g.n - 1; const v = (i) => g.datos[i * N + 13];
  if (avance <= v(0)) return 0; if (avance >= v(b)) return b * g.paso;
  while (b - a > 1) { const m = (a + b) >> 1; if (v(m) <= avance) a = m; else b = m; }
  return (a + (avance - v(a)) / Math.max(v(b) - v(a), 1e-6)) * g.paso;
}

// Compacta en texto para guardarla. Una vuelta de dos minutos pesa unos 45 KB.
export function empacar(g) {
  const e = new Int16Array(g.n * N); for (let i = 0; i < e.length; i++) e[i] = limitar(Math.round(g.datos[i] * ESCALA[i % N]), -32767, 32767);
  const b = new Uint8Array(e.buffer); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return { v: 1, n: g.n, d: btoa(s) };
}
export function desempacar(p) {
  try {
    if (p?.v !== 1 || !Number.isInteger(p.n) || p.n < 2 || p.n > 20000) return null;
    const s = atob(p.d); if (s.length !== p.n * N * 2) return null;
    const b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i);
    return { paso: PASO, n: p.n, datos: Array.from(new Int16Array(b.buffer), (v, i) => v / ESCALA[i % N]) };
  } catch { return null; }
}

export function aCSV(g) {
  const filas = [['tiempo_s', ...CAMPOS].join(',')];
  for (let i = 0; i < g.n; i++) filas.push([(i * g.paso).toFixed(1), ...g.datos.slice(i * N, i * N + N).map((v) => +v.toFixed(4))].join(','));
  return filas.join('\n');
}

// Compara dos vueltas en los mismos puntos del recorrido: velocidades y diferencia de tiempo acumulada.
export function comparar(a, b, paso = 10) {
  const r = [], fin = Math.min(a.datos[(a.n - 1) * N + 13], b.datos[(b.n - 1) * N + 13]);
  for (let m = 0; m <= fin; m += paso) { const ta = tiempoEn(a, m), tb = tiempoEn(b, m); r.push({ metro: m, a: interpolar(a, ta).rapidez, b: interpolar(b, tb).rapidez, dif: ta - tb }); }
  return r;
}
