// Tramos dibujados por el jugador: limpia el trazo, revisa que se pueda correr y lo convierte en texto para compartir.
import { NOMBRES_SUP, FUERA } from './superficies.js';

export const MUNDO_PROPIO = 1000;
const largo = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0);

// Reparte puntos parejos cada ~35 m sobre el trazo y lo suaviza para que no queden esquinas.
export function limpiarTrazo(crudo, cada = 35) {
  let p = crudo.filter((a, i) => !i || Math.hypot(a[0] - crudo[i - 1][0], a[1] - crudo[i - 1][1]) > 0.5);
  if (p.length < 3) return [];
  const total = largo(p), n = Math.round(total / cada); if (n < 8) return [];
  const r = []; let i = 0, avance = 0;
  for (let k = 0; k < n; k++) {
    const meta = (k * total) / n;
    for (;;) { const a = p[i % p.length], b = p[(i + 1) % p.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (avance + d >= meta || i > p.length) { const u = d ? (meta - avance) / d : 0; r.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); break; } avance += d; i++; }
  }
  p = r;
  for (let v = 0; v < 3; v++) p = p.map((a, j) => { const x = p[(j - 1 + n) % n], y = p[(j + 1) % n]; return [(x[0] + 2 * a[0] + y[0]) / 4, (x[1] + 2 * a[1] + y[1]) / 4]; });
  return p.map((a) => a.map((v) => Math.round(v * 10) / 10));
}

// Devuelve null si el trazado sirve, o el motivo para mostrar.
export function revisarTrazado(p, mundo = MUNDO_PROPIO) {
  if (!Array.isArray(p) || p.length < 8 || p.length > 400 || p.some((a) => !Array.isArray(a) || a.length !== 2 || !a.every(Number.isFinite))) return 'El trazado es muy corto. Dibuja un circuito más largo.';
  const l = largo(p), n = p.length, borde = mundo / 2 - 60;
  if (l < 500) return 'El trazado es muy corto. Dibuja un circuito más largo.';
  if (l > 7000) return 'El trazado es muy largo. El máximo es 7 km.';
  if (p.some(([x, z]) => Math.abs(x) > borde || Math.abs(z) > borde)) return 'El trazado se acerca mucho al borde del mapa.';
  const separados = Math.ceil(90 / (l / n));
  for (let i = 0; i < n; i++) for (let j = i + separados; j < n; j++) if (n - (j - i) >= separados && Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) < 45) return 'El camino se cruza o pasa muy cerca de sí mismo.';
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], A = Math.hypot(b[0] - a[0], b[1] - a[1]), B = Math.hypot(c[0] - b[0], c[1] - b[1]), C = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; if (area > 1 && (A * B * C) / (4 * area) < 13) return 'Hay una curva demasiado cerrada.';
  }
  return null;
}

export function crearTramoPropio({ nombre, puntos, superficie = 'ripio', paisaje = 'pasto', lomas = 2, baches = 6, id }) {
  return { id: id ?? `propio-${Math.abs(puntos.flat().reduce((h, v) => (h * 31 + Math.round(v * 10)) | 0, 7)).toString(36)}`, nombre: String(nombre || 'Mi tramo').replace(/[<>&"]/g, '').slice(0, 24), propio: true, mundo: MUNDO_PROPIO, mitad: 3.75, paisaje, superficie: [[0, superficie]], lomas, baches, vados: 0, hora: 'tarde', semilla: 7, puntos };
}
export function validarTramoPropio(d) {
  if (!d || revisarTrazado(d.puntos)) return undefined;
  const s = d.superficie?.[0]?.[1] ?? d.superficie;
  return crearTramoPropio({ nombre: d.nombre, puntos: d.puntos, superficie: NOMBRES_SUP.includes(s) ? s : 'ripio', paisaje: Object.hasOwn(FUERA, d.paisaje ?? '') ? d.paisaje : 'pasto', lomas: Math.min(8, Math.max(0, d.lomas | 0)), baches: Math.min(30, Math.max(0, d.baches | 0)) });
}
export const codificarTramo = (d) => btoa(unescape(encodeURIComponent(JSON.stringify({ nombre: d.nombre, puntos: d.puntos, superficie: d.superficie[0][1], paisaje: d.paisaje, lomas: d.lomas, baches: d.baches }))));
export function decodificarTramo(texto) { try { return validarTramoPropio(JSON.parse(decodeURIComponent(escape(atob(texto.trim()))))) ?? null; } catch { return null; } }
