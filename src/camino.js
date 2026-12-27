// El camino: una cinta por cada superficie, con huellas y cunetas, mas baches, agua y linea de largada.
import * as T from '../lib/three.module.js';
import { NOMBRES_SUP } from './superficies.js';
import { textura, texturaCamino } from './texturas.js';

export function crearCamino(pista, calidad) {
  const { n, mitad: m, mod } = pista, grupo = new T.Group(), borde = m + 2.9, ancho = borde * 2, brillan = [];
  const D = [-borde, -m - 2.3, -m - 1.4, -m - 0.5, -m + 0.4, -1.5, -0.85, 0, 0.85, 1.5, m - 0.4, m + 0.5, m + 1.4, m + 2.3, borde], B = D.map((d) => { const a = Math.abs(d) - m; return a > 2.5 ? -0.24 : a > 1.2 && a < 1.6 ? -0.11 : 0.02; });
  const punto = (i, d, sube) => { const x = pista.x[i] + Math.cos(pista.yaw[i]) * d, z = pista.z[i] - Math.sin(pista.yaw[i]) * d; return [x, pista.altura(x, z) + sube, z]; };
  // Tramos continuos de una misma superficie, cortados en pedazos para no dibujar los que no se ven
  const cortes = []; for (let i = 0; i < n;) { let f = i + 1; while (f < n && pista.tipo[f] === pista.tipo[i] && f - i < 120) f++; cortes.push([i, f, NOMBRES_SUP[pista.tipo[i]]]); i = f; }
  const mats = {};
  for (const tipo of new Set(cortes.map((c) => c[2]))) {
    const t = texturaCamino(tipo, m, ancho, calidad === 'baja' ? 512 : 1024, calidad === 'alta' ? 12 : 6);
    const comun = { map: t.map, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 };
    mats[tipo] = calidad === 'baja' ? new T.MeshLambertMaterial(comun) : new T.MeshStandardMaterial({ ...comun, normalMap: t.normalMap, roughness: t.roughness, metalness: 0, envMapIntensity: 0.6 });
    if (calidad !== 'baja') brillan.push([mats[tipo], t.roughness]);
  }
  for (const [a, b, tipo] of cortes) {
    const F = b - a + 1, W = D.length, pos = [], uv = [], ind = [];
    for (let f = 0; f < F; f++) { const i = mod(a + f); D.forEach((d, k) => { pos.push(...punto(i, d, B[k])); uv.push(0.5 - d / ancho, (a + f) / ancho); }); }
    for (let f = 0; f < F - 1; f++) for (let k = 0; k < W - 1; k++) { const i = f * W + k; ind.push(i, i + W, i + 1, i + 1, i + W, i + W + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals();
    // Las normales miran hacia arriba aunque el orden de los triangulos cambie
    const N = g.attributes.normal; if (N.getY(W * 2 + 7) < 0) { for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; }
    const o = new T.Mesh(g, mats[tipo]); o.receiveShadow = true; o.renderOrder = 0; grupo.add(o);
  }
  // Calcomania sobre el suelo, siguiendo su forma
  const calco = (i, d, largo, an, mat, sube, partes = 4) => {
    const g = new T.PlaneGeometry(an, largo, partes, partes), p = g.attributes.position, s = Math.sin(pista.yaw[i]), c = Math.cos(pista.yaw[i]), ox = pista.x[i] + c * d, oz = pista.z[i] - s * d;
    for (let k = 0; k < p.count; k++) { const u = -p.getX(k), v = p.getY(k), x = ox + c * u + s * v, z = oz - s * u + c * v; p.setXYZ(k, x, pista.altura(x, z) + sube, z); }
    g.computeVertexNormals(); const o = new T.Mesh(g, mat); o.renderOrder = 1; o.receiveShadow = true; grupo.add(o); return o;
  };
  const plano = (t, extra = {}) => new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4, side: T.DoubleSide, ...extra });
  const hoyo = plano(textura(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, 'rgba(28,20,14,.85)'); q.addColorStop(0.6, 'rgba(48,34,22,.6)'); q.addColorStop(1, 'rgba(60,44,28,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }));
  for (const b of pista.baches) calco(b.i, b.lat, b.radio * 2.3, b.radio * 2.3, hoyo, 0.03);
  calco(0, 0, 1.2, m * 2, plano(textura(384, 64, (g) => { for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(22,22,24,.9)' : 'rgba(242,238,226,.92)'; g.fillRect(i * 32, j * 32, 32, 32); } })), 0.035, 8);
  const agua = new T.MeshStandardMaterial({ color: '#6b7f86', transparent: true, opacity: 0.72, roughness: 0.06, metalness: 0.1, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6, side: T.DoubleSide });
  for (const v of pista.vados) calco(v, 0, 12, m * 2 + 1.6, agua, 0.05, 10);
  return { grupo, mojar(lluvia) { for (const [mat, base] of brillan) { mat.roughness = base * (1 - 0.72 * lluvia); mat.color.setScalar(1 - 0.32 * lluvia); mat.normalScale.setScalar(1 - 0.35 * lluvia); } } };
}
