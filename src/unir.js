// Junta piezas quietas en una sola malla por material: el computador dibuja mucho mas rapido una grande que cien chicas.
import * as T from '../lib/three.module.js';

// partes: [geometria, color] -> una geometria con el color en los vertices
export function unir(partes) {
  const p = [], n = [], c = [];
  for (const [geo, color] of partes) {
    const g = geo.index ? geo.toNonIndexed() : geo, k = new T.Color(color);
    for (const v of g.attributes.position.array) p.push(v); for (const v of g.attributes.normal.array) n.push(v); for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b);
  }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); r.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return r;
}

// Reemplaza las mallas hijas directas por una por material. Las de la lista "menos" quedan aparte.
export function fundir(grupo, menos = []) {
  const mapa = new Map();
  for (const o of [...grupo.children]) if (o.isMesh && !Array.isArray(o.material) && !menos.includes(o)) { if (!mapa.has(o.material)) mapa.set(o.material, []); mapa.get(o.material).push(o); }
  const r = new Map();
  for (const [mat, l] of mapa) {
    const p = [], n = [], u = []; let sombra = false;
    for (const o of l) { o.updateMatrix(); const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); for (const v of g.attributes.position.array) p.push(v); for (const v of g.attributes.normal.array) n.push(v); const q = g.attributes.uv?.array ?? new Float32Array(g.attributes.position.count * 2); for (const v of q) u.push(v); sombra ||= o.castShadow; grupo.remove(o); g.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    const m = new T.Mesh(g, mat); m.castShadow = sombra; m.receiveShadow = l.some((o) => o.receiveShadow); grupo.add(m); r.set(mat, m);
  }
  return r;
}
