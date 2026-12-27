// Texturas generadas por codigo: ninguna viene de un archivo externo.
import * as T from '../lib/three.module.js';
import { SUPERFICIES } from './superficies.js';
import { azar, limitar } from './util.js';

export const LETRA = '"Bahnschrift", "Arial Narrow", "Roboto Condensed", sans-serif';
export function lienzo(ancho, alto) { const c = document.createElement('canvas'); c.width = ancho; c.height = alto; return [c, c.getContext('2d')]; }
export function textura(ancho, alto, dibujar) { const [c, g] = lienzo(ancho, alto); dibujar(g); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }

// Ruido que calza consigo mismo en los bordes, para repetirlo sin que se note la union.
function ruido(lado, celdas, r) {
  const m = Float32Array.from({ length: celdas * celdas }, () => r()), o = new Float32Array(lado * lado), k = celdas / lado, xs = new Int32Array(lado), us = new Float32Array(lado);
  for (let i = 0; i < lado; i++) { const f = i * k, u = f - Math.floor(f); xs[i] = Math.floor(f); us[i] = u * u * (3 - 2 * u); }
  for (let j = 0; j < lado; j++) { const a = xs[j] * celdas, b = ((xs[j] + 1) % celdas) * celdas, v = us[j]; for (let i = 0; i < lado; i++) { const p = xs[i], q = (p + 1) % celdas, u = us[i]; const s = m[a + p] + (m[a + q] - m[a + p]) * u; o[j * lado + i] = s + (m[b + p] + (m[b + q] - m[b + p]) * u - s) * v; } }
  return o;
}
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function texturaDetalle() {
  const L = 512, r = azar(11), a = ruido(L, 256, r), b = ruido(L, 64, r), [c, g] = lienzo(L, L), img = g.createImageData(L, L);
  for (let i = 0; i < L * L; i++) { const v = 60 + 90 * a[i] + 80 * b[i] + (r() - 0.5) * 40; const p = i * 4; img.data[p] = img.data[p + 1] = img.data[p + 2] = v; img.data[p + 3] = 255; }
  g.putImageData(img, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}

// Corte transversal del camino completo: huellas, borde suelto y cuneta. Devuelve color y relieve.
const hechas = new Map(); // se guardan: al volver a un tramo ya estan listas
export function texturaCamino(tipo, mitad, ancho, lado, anisotropia) {
  const clave = [tipo, mitad, lado, anisotropia].join(); if (!hechas.has(clave)) { if (hechas.size > 7) { const [k, v] = hechas.entries().next().value; v.map.dispose(); v.normalMap.dispose(); hechas.delete(k); } hechas.set(clave, crear(tipo, mitad, ancho, lado, anisotropia)); } return hechas.get(clave);
}
function crear(tipo, mitad, ancho, lado, anisotropia) {
  const S = SUPERFICIES[tipo], r = azar(tipo.length * 97 + tipo.charCodeAt(0)), L = lado, C = [rgb(S.color[0]), rgb(S.color[1])];
  const grueso = ruido(L, 16, r), medio = ruido(L, 64, r), fino = ruido(L, 256, r), alto = new Float32Array(L * L), [c, g] = lienzo(L, L), img = g.createImageData(L, L), D = img.data;
  const firme = tipo === 'asfalto', blanco = tipo === 'nieve', hielo = tipo === 'hielo', arena = tipo === 'arena', barro = tipo === 'barro';
  const borde = firme ? [150, 128, 98] : blanco || hielo ? [240, 244, 248] : C[0].map((v) => v * 0.86);
  // Lo que depende solo de la posicion a lo ancho se calcula una vez por columna
  const hue = new Float32Array(L), afu = new Float32Array(L), alf = new Float32Array(L), lomo = new Float32Array(L);
  for (let i = 0; i < L; i++) { const d = Math.abs((i / L - 0.5) * ancho), h = (d - 0.85) / 0.3; hue[i] = firme ? 0 : Math.exp(-h * h); afu[i] = limitar((d - mitad + 0.25) / 0.6, 0, 1); alf[i] = limitar((ancho / 2 - d) / 1.1, 0, 1); lomo[i] = d < 0.4 ? 0.25 : 0; }
  const oscuro = barro ? 0.3 : blanco ? 0.1 : 0.16, [A0, A1, A2] = C[0], [B0, B1, B2] = C[1], [E0, E1, E2] = borde;
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
    const k = j * L + i, gr = grueso[k], me = medio[k], fi = fino[k], n = gr * 0.5 + me * 0.3 + fi * 0.2, huella = hue[i], fu = afu[i], al = alf[i];
    let luz = 0.8 + 0.4 * n + (r() - 0.5) * (firme ? 0.14 : 0.1), z = me * 0.35 + fi * (firme ? 0.5 : 0.9);
    if (!firme) { luz *= 1 - huella * oscuro; z = z * (1 - huella * 0.7) - huella * 1.6 + lomo[i]; }
    if (arena) z += 0.5 * Math.sin((j / L) * 163.4 + me * 5) * (1 - huella);
    if (hielo) { z *= 0.25; luz = 0.9 + 0.2 * gr + (fi > 0.86 ? 0.12 : 0); }
    alto[k] = z + (me * 0.9 + fi * 1.1 - z) * fu; const p = k * 4, u0 = A0 + (B0 - A0) * n, u1 = A1 + (B1 - A1) * n, u2 = A2 + (B2 - A2) * n;
    D[p] = (u0 + (E0 - u0) * fu) * luz; D[p + 1] = (u1 + (E1 - u1) * fu) * luz; D[p + 2] = (u2 + (E2 - u2) * fu) * luz; D[p + 3] = 255 * (al * 1.6 - (1 - al) * fi * 1.5);
  }
  g.putImageData(img, 0, 0);
  const px = L / ancho, equis = (x) => (x + ancho / 2) * px;
  if (firme) { // demarcacion
    g.fillStyle = 'rgba(238,236,228,.86)'; for (const s of [-1, 1]) g.fillRect(equis(s * (mitad - 0.28)) - 0.06 * px, 0, 0.12 * px, L); g.fillRect(equis(0) - 0.06 * px, L * 0.1, 0.12 * px, L * 0.36);
    g.strokeStyle = 'rgba(20,20,22,.5)'; g.lineWidth = 0.02 * px; for (let i = 0; i < 9; i++) { let a = r() * L, b = r() * L; g.beginPath(); g.moveTo(a, b); for (let k = 0; k < 9; k++) { a += (r() - 0.5) * 60; b += (r() - 0.3) * 50; g.lineTo(a, b); } g.stroke(); }
  } else if (!hielo) { // piedras sueltas: casi ninguna en la huella
    for (let i = 0; i < (blanco ? 160 : 3200); i++) {
      const x = (r() - 0.5) * mitad * 2.3, d = Math.abs(Math.abs(x) - 0.85); if (d < 0.32 && r() < 0.85) continue;
      const a = equis(x), b = r() * L, q = (0.01 + r() * r() * r() * 0.045) * px, claro = r() < 0.5, f = blanco ? 1 : 0.6 + r() * 0.8, w = blanco ? [120, 112, 104] : C[1].map((v) => limitar(v * f + (claro ? 24 : -14), 0, 255));
      g.fillStyle = `rgb(${w.map(Math.round)})`; g.beginPath(); g.ellipse(a, b, q, q * (0.6 + r() * 0.4), r() * 3, 0, 7); g.fill();
      const e = Math.max(1, q | 0); for (let v = -e; v <= e; v++) for (let u = -e; u <= e; u++) { const X = (a | 0) + u, Y = ((b | 0) + v + L) % L; if (X >= 0 && X < L && u * u + v * v <= e * e) alto[Y * L + X] += 1.6 * (1 - (u * u + v * v) / (e * e + 1)); }
    }
  }
  const [cn, gn] = lienzo(L, L), im = gn.createImageData(L, L), Q = im.data;
  for (let j = 0; j < L; j++) { const f = j * L, sub = ((j + 1) % L) * L, baj = ((j - 1 + L) % L) * L; for (let i = 0; i < L; i++) { const dx = (alto[f + (i < L - 1 ? i + 1 : i)] - alto[f + (i ? i - 1 : 0)]) * 1.5, dy = (alto[sub + i] - alto[baj + i]) * 1.5, m = 127 / Math.sqrt(dx * dx + dy * dy + 4.84), p = (f + i) * 4; Q[p] = 128 - dx * m; Q[p + 1] = 128 - dy * m; Q[p + 2] = 128 + 2.2 * m; Q[p + 3] = 255; } }
  gn.putImageData(im, 0, 0);
  const listo = (q, color) => { const t = new T.CanvasTexture(q); t.wrapT = T.RepeatWrapping; t.anisotropy = anisotropia; t.flipY = false; t.userData.fija = true; if (color) t.colorSpace = T.SRGBColorSpace; return t; };
  return { map: listo(c, true), normalMap: listo(cn, false), roughness: { ripio: 0.95, arena: 0.95, barro: 0.62, nieve: 0.8, hielo: 0.16, asfalto: 0.88 }[tipo] };
}

export function texturaPasto(seco) {
  return textura(128, 128, (g) => {
    const r = azar(4); g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const x = 8 + r() * 112, a = 40 + r() * 80, d = (r() - 0.5) * 50, v = 0.75 + r() * 0.5; g.strokeStyle = seco ? `rgb(${190 * v},${160 * v},${92 * v})` : `rgb(${112 * v},${132 * v},${58 * v})`; g.lineWidth = 2.5 + r() * 2; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x, 128 - a * 0.6, x + d * 0.7, 128 - a); g.stroke(); }
  });
}
