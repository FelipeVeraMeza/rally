// Terreno en bloques: cerca del camino con todo el detalle, lejos con menos triangulos.
import * as T from '../lib/three.module.js';
import { texturaDetalle } from './texturas.js';
import { mezclar, relieve, suave } from './util.js';

const BLOQUE = 64;
// Color de base, color alterno y roca de cada paisaje
const PALETA = { pasto: [[0.29, 0.34, 0.13], [0.46, 0.42, 0.2], [0.42, 0.37, 0.31]], desierto: [[0.62, 0.44, 0.26], [0.7, 0.54, 0.35], [0.5, 0.33, 0.24]], nevado: [[0.8, 0.85, 0.9], [0.68, 0.75, 0.83], [0.33, 0.33, 0.36]] };

export function crearTerreno(pista) {
  const { lado, paso, alturas, mundo, mitad } = pista, medio = mundo / 2, P = PALETA[pista.def.paisaje] ?? PALETA.pasto, grupo = new T.Group(), nieve = pista.def.paisaje === 'nevado';
  const H = (k, j) => alturas[Math.min(lado - 1, Math.max(0, j)) * lado + Math.min(lado - 1, Math.max(0, k))];
  const lin = new T.Color();
  const mat = new T.MeshLambertMaterial({ vertexColors: true, map: texturaDetalle() });
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      float grano = texture2D(map, vMapUv).r * 0.55 + texture2D(map, vMapUv * 0.17).r * 0.45, zona = texture2D(map, vMapUv * 0.021).r;
      diffuseColor.rgb *= 0.42 + 0.72 * grano + 0.5 * (zona - 0.35);`);
  };
  for (let bj = 0; bj < lado - 1; bj += BLOQUE) for (let bk = 0; bk < lado - 1; bk += BLOQUE) {
    const fk = Math.min(bk + BLOQUE, lado - 1), fj = Math.min(bj + BLOQUE, lado - 1); let cerca = false;
    for (let j = bj; j <= fj && !cerca; j += 2) for (let k = bk; k <= fk; k += 2) if (pista.lejania(k * paso - medio, j * paso - medio) < 40) { cerca = true; break; }
    const e = cerca ? 1 : 4, ks = [], js = []; for (let k = bk; k < fk; k += e) ks.push(k); ks.push(fk); for (let j = bj; j < fj; j += e) js.push(j); js.push(fj);
    // Una falda alrededor tapa la union entre bloques de distinto detalle
    const K = [ks[0], ...ks, fk], J = [js[0], ...js, fj], W = K.length, N = W * J.length, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), uv = new Float32Array(N * 2);
    for (let b = 0; b < J.length; b++) for (let a = 0; a < W; a++) {
      const k = K[a], j = J[b], i = b * W + a, x = k * paso - medio, z = j * paso - medio, falda = a === 0 || b === 0 || a === W - 1 || b === J.length - 1, d = pista.lejania(x, z);
      let y = H(k, j); const nx = (H(k - 1, j) - H(k + 1, j)) / (2 * paso), nz = (H(k, j - 1) - H(k, j + 1)) / (2 * paso), m = 1 / Math.hypot(nx, 1, nz);
      if (d < mitad + 2.6) y -= 0.2; // queda bajo la cinta del camino
      pos.set([x, falda ? y - 3 : y, z], i * 3); nor.set([nx * m, m, nz * m], i * 3); uv.set([x / 9, z / 9], i * 2);
      const roca = suave(nieve ? 0.16 : 0.1, nieve ? 0.4 : 0.3, 1 - m), mancha = suave(0.35, 0.65, relieve(x / 24, z / 24, 3)), borde = suave(mitad + 6, mitad + 1, d) * (nieve ? 0 : 0.5);
      for (let c = 0; c < 3; c++) { let v = mezclar(mezclar(P[0][c], P[1][c], mancha), P[2][c], roca); v = mezclar(v, P[1][c] * 0.92, borde); col[i * 3 + c] = v; }
      lin.setRGB(col[i * 3], col[i * 3 + 1], col[i * 3 + 2], T.SRGBColorSpace); col.set([lin.r * 1.35, lin.g * 1.35, lin.b * 1.35], i * 3);
    }
    const ind = new Uint16Array((W - 1) * (J.length - 1) * 6); let q = 0;
    for (let b = 0; b < J.length - 1; b++) for (let a = 0; a < W - 1; a++) { const i = b * W + a; ind.set([i, i + W, i + 1, i + 1, i + W, i + W + 1], q); q += 6; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ind, 1));
    const o = new T.Mesh(g, mat); o.receiveShadow = true; grupo.add(o);
  }
  return grupo;
}
