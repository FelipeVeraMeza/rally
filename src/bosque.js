// Lo que rodea el camino: arboles, rocas, pasto, letreros, publico, banderas y el portico de largada.
import * as T from '../lib/three.module.js';
import { LETRA, textura, texturaPasto } from './texturas.js';
import { fundir, unir } from './unir.js';
import { azar, limitar, mezclar } from './util.js';

const ZONA = 150; // metros: se dibujan solo las zonas que se ven

export function crearBosque(pista, decorado, calidad) {
  const grupo = new T.Group(), o = new T.Object3D(), color = new T.Color(), { paisaje } = pista.def, nevado = paisaje === 'nevado', desierto = paisaje === 'desierto';
  const zonas = (lista) => { const m = new Map(); for (const a of lista) { const k = `${Math.floor(a.x / ZONA)},${Math.floor(a.z / ZONA)}`; if (!m.has(k)) m.set(k, []); m.get(k).push(a); } return m.values(); };
  const poner = (geo, mat, lista, pintar, { sombra = true, hundir = 0.15, estirar = null } = {}) => {
    for (const z of zonas(lista)) {
      const m = new T.InstancedMesh(geo, mat, z.length);
      z.forEach((a, i) => { o.position.set(a.x, a.y - hundir, a.z); o.rotation.set(0, a.giro, 0); o.scale.setScalar(a.s); if (estirar) o.scale.y *= estirar(a); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, pintar(a)); });
      m.castShadow = sombra; m.receiveShadow = sombra; m.computeBoundingSphere(); grupo.add(m);
    }
  };
  const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const cono = (radio, alto, y) => new T.ConeGeometry(radio, alto, 8).translate(0, y, 0), tubo = (a, b, alto, y = 0) => new T.CylinderGeometry(a, b, alto, 6).translate(0, alto / 2 + y - 0.3, 0), copa = (radio, x, y, z) => new T.IcosahedronGeometry(radio, 1).scale(1, 0.85, 1).translate(x, y, z);
  if (desierto) {
    const cactus = unir([[tubo(0.24, 0.28, 3.6), '#ffffff'], [new T.CylinderGeometry(0.15, 0.15, 0.9, 6).rotateZ(1.57).translate(0.5, 1.5, 0), '#ffffff'], [tubo(0.15, 0.17, 1.3, 1.6).translate(0.92, 0, 0), '#ffffff'], [new T.CylinderGeometry(0.14, 0.14, 0.7, 6).rotateZ(1.57).translate(-0.42, 1.0, 0), '#ffffff'], [tubo(0.14, 0.15, 0.9, 1.1).translate(-0.74, 0, 0), '#ffffff']]);
    const mata = unir([[copa(0.7, 0, 0.35, 0), '#ffffff'], [copa(0.5, 0.55, 0.25, 0.2), '#ffffff'], [copa(0.45, -0.4, 0.25, -0.35), '#ffffff']]);
    poner(cactus, mat, decorado.arboles.filter((a) => a.tono < 0.45), (a) => color.setHSL(0.27 + a.tono * 0.06, 0.28, 0.27));
    poner(mata, mat, decorado.arboles.filter((a) => a.tono >= 0.45), (a) => color.setHSL(0.12 + a.tono * 0.05, 0.32, 0.34));
  } else {
    const h = nevado ? '#f4f8fb' : '#ffffff', capas = [[1.95, 2.4, 2.1], [1.6, 2.2, 3.3], [1.2, 2, 4.5], [0.75, 1.8, 5.7]];
    const pino = unir([[tubo(0.15, 0.24, 2), '#5b4230'], ...capas.map(([r, a, y]) => [cono(r, a, y), '#ffffff']), ...(nevado ? capas.map(([r, a, y]) => [cono(r * 0.72, a * 0.72, y + a * 0.2), h]) : [])]);
    const frondoso = unir([[tubo(0.16, 0.26, 2.8), '#6b523b'], [copa(1.6, 0, 3.7, 0), '#ffffff'], [copa(1.15, 1, 3.1, 0.4), '#ffffff'], [copa(1.1, -0.8, 3.2, -0.6), '#ffffff'], [copa(0.9, 0.2, 4.6, 0.5), '#ffffff']]);
    const limite = nevado ? 2 : 0.66;
    poner(pino, mat, decorado.arboles.filter((a) => a.tono < limite), (a) => (nevado ? color.setHSL(0.38, 0.2, 0.3 + a.tono * 0.12) : color.setHSL(0.29 + a.tono * 0.08, 0.34, 0.16 + a.tono * 0.12)));
    if (!nevado) poner(frondoso, mat, decorado.arboles.filter((a) => a.tono >= limite), (a) => color.setHSL(0.07 + (a.tono - 0.66) * 0.45, 0.5, 0.3));
  }
  const piedra = new T.IcosahedronGeometry(1, 1).scale(1, 0.72, 1.1), q = piedra.attributes.position, r = azar(8), mueve = new Map();
  for (let i = 0; i < q.count; i++) { const k = [q.getX(i), q.getY(i), q.getZ(i)].map((v) => v.toFixed(3)).join(); if (!mueve.has(k)) mueve.set(k, 0.82 + r() * 0.34); const f = mueve.get(k); q.setXYZ(i, q.getX(i) * f, q.getY(i) * f, q.getZ(i) * f); }
  piedra.computeVertexNormals(); poner(unir([[piedra, nevado ? '#8b909a' : desierto ? '#a2714e' : '#8a8478']]), mat, decorado.rocas, (a) => color.setScalar(0.85 + (a.giro % 1) * 0.3));

  // Matas de pasto junto al camino
  const cuantas = nevado ? 0 : { baja: 0, media: 7000, alta: 16000 }[calidad] * (desierto ? 0.4 : 1);
  if (cuantas) {
    const lista = [], z = azar(33); for (let k = 0; k < cuantas; k++) { const i = Math.floor(z() * pista.n), d = (z() < 0.5 ? -1 : 1) * (pista.mitad + 1.9 + z() * z() * 10), x = pista.x[i] + Math.cos(pista.yaw[i]) * d, w = pista.z[i] - Math.sin(pista.yaw[i]) * d; if (pista.lejania(x, w) < pista.mitad + 1) continue; lista.push({ x, z: w, y: pista.altura(x, w), s: 0.35 + z() * 0.45, giro: z() * 6.28, tono: z() }); }
    const a = new T.PlaneGeometry(1.1, 0.8).translate(0, 0.38, 0), b = a.clone().rotateY(1.05), c = a.clone().rotateY(2.1), g = new T.BufferGeometry(); for (const k of ['position', 'uv']) g.setAttribute(k, new T.Float32BufferAttribute([a, b, c].flatMap((e) => { const v = [...e.toNonIndexed().attributes[k].array], n = k === 'uv' ? 2 : 3, r = []; for (let i = 0; i < v.length; i += n * 3) r.push(...v.slice(i, i + n), ...v.slice(i + n * 2, i + n * 3), ...v.slice(i + n, i + n * 2)); return [...v, ...r]; }), k === 'uv' ? 2 : 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(Array.from({ length: g.attributes.position.count * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    poner(g, new T.MeshLambertMaterial({ map: texturaPasto(desierto), alphaTest: 0.35 }), lista, (e) => color.setHSL(0.14 + e.tono * 0.07, 0.35, 0.5 + e.tono * 0.2), { sombra: false, hundir: 0.05 });
  }

  // Letreros de curva: se botan al chocarlos
  const flecha = (derecha) => textura(128, 128, (g) => { g.fillStyle = '#ffc91f'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#15181c'; g.lineWidth = 24; g.beginPath(); const s = derecha ? 1 : -1; g.moveTo(64 - 22 * s, 20); g.lineTo(64 + 24 * s, 64); g.lineTo(64 - 22 * s, 108); g.stroke(); });
  const letreros = [], gPoste = unir([[new T.BoxGeometry(0.1, 1.2, 0.08).translate(0, 0.4, -0.06), '#5a4b3e'], [new T.BoxGeometry(1.15, 1.15, 0.05).translate(0, 1.35, 0), '#5a4b3e']]), gCara = new T.PlaneGeometry(1.15, 1.15).translate(0, 1.35, 0.03);
  for (const derecha of [true, false]) {
    const l = decorado.carteles.filter((d) => d.derecha === derecha); if (!l.length) continue; const mallas = [new T.InstancedMesh(gPoste, new T.MeshLambertMaterial({ vertexColors: true }), l.length), new T.InstancedMesh(gCara, new T.MeshLambertMaterial({ map: flecha(derecha) }), l.length)];
    mallas[0].castShadow = true; l.forEach((d, i) => letreros.push({ d, i, mallas, cae: 0 })); for (const m of mallas) { m.frustumCulled = false; grupo.add(m); }
  }
  const eje = new T.Vector3();
  function parar(l) { // posicion del letrero segun cuanto ha caido
    const { d, cae } = l, v = d.caido ?? { vx: 0, vz: 0 }, k = cae * (2 - cae), h = Math.atan2(v.vx, v.vz); o.position.set(d.x + v.vx * 0.22 * k, d.y + Math.sin(cae * 3.14) * 0.5 + (cae ? 0.05 : 0), d.z + v.vz * 0.22 * k); o.rotation.set(0, d.giro, 0); o.scale.setScalar(1);
    if (cae) o.rotateOnWorldAxis(eje.set(Math.cos(h), 0, -Math.sin(h)), 1.5 * k); o.updateMatrix(); for (const m of l.mallas) { m.setMatrixAt(l.i, o.matrix); m.instanceMatrix.needsUpdate = true; }
  }
  letreros.forEach(parar);

  // Publico: salta, y se aleja si el auto se le viene encima
  const persona = unir([[new T.CapsuleGeometry(0.2, 0.55, 3, 8).translate(0, 1.05, 0), '#ffffff'], [new T.CylinderGeometry(0.16, 0.13, 0.75, 6).translate(0, 0.38, 0), '#3a3f4a'], [new T.SphereGeometry(0.14, 8, 6).translate(0, 1.62, 0), '#c99a78']]);
  const gente = decorado.publico, masa = new T.InstancedMesh(persona, new T.MeshLambertMaterial({ vertexColors: true }), Math.max(1, gente.length)); masa.count = gente.length; masa.castShadow = true; masa.frustumCulled = false; grupo.add(masa);
  const colores = ['#c8452f', '#2f62c8', '#e0a92e', '#3c8f5a', '#e8e4d8', '#7a4ea0', '#30343c']; gente.forEach((p, i) => { p.huye = 0; masa.setColorAt(i, color.set(colores[Math.floor(p.color * colores.length)])); });
  // Cinta delante del publico
  const fijo = new T.Group(); grupo.add(fijo);
  const cinta = new T.MeshBasicMaterial({ color: '#e24a2e', side: T.DoubleSide }), palo = new T.MeshLambertMaterial({ color: '#d8d2c2' });
  for (let i = 0; i + 1 < gente.length; i++) { const a = gente[i], b = gente[i + 1], largo = Math.hypot(a.x - b.x, a.z - b.z); if (largo > 12) continue; const m = new T.Mesh(new T.PlaneGeometry(largo, 0.07), cinta); const f = 1.6, ax = a.x + Math.sin(a.giro) * f, az = a.z + Math.cos(a.giro) * f, bx = b.x + Math.sin(b.giro) * f, bz = b.z + Math.cos(b.giro) * f; m.position.set((ax + bx) / 2, (pista.altura(ax, az) + pista.altura(bx, bz)) / 2 + 0.95, (az + bz) / 2); m.scale.x = Math.hypot(ax - bx, az - bz) / largo; m.rotation.y = -Math.atan2(bz - az, bx - ax); const e = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, 1.1, 5), palo); e.position.set(ax, pista.altura(ax, az) + 0.5, az); fijo.add(m, e); }

  // Banderas de la zona de largada
  const tela = ['#e24a2e', '#ffc91f', '#1d4fd8'].map((c) => new T.MeshLambertMaterial({ color: c, side: T.DoubleSide })), gTela = new T.PlaneGeometry(0.7, 1.5, 1, 4).translate(0.38, 1.6, 0), telas = [];
  for (const b of decorado.banderas) { const p = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 2.5, 5).translate(0, 1.2, 0), palo), f = new T.Mesh(gTela, tela[b.color]); p.position.set(b.x, b.y, b.z); f.position.copy(p.position); f.castShadow = true; fijo.add(p); grupo.add(f); telas.push(f); }
  fundir(fijo);

  // Portico
  const ancho = pista.mitad * 2 + 4.6, portico = new T.Group(), metal = new T.MeshLambertMaterial({ color: '#e8e4d8' });
  const lona = new T.MeshLambertMaterial({ map: textura(1024, 128, (g) => { g.fillStyle = '#1d4fd8'; g.fillRect(0, 0, 1024, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#15181c' : '#f4f1e8'; g.fillRect(i * 32, j * 32, 32, 32); g.fillRect(896 + i * 32, j * 32, 32, 32); } g.fillStyle = '#f4f1e8'; g.font = `900 92px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RALLY', 512, 70); }) });
  const viga = new T.Mesh(new T.BoxGeometry(ancho, 1.55, 0.35), [metal, metal, metal, metal, lona, lona]); viga.position.y = 5.6; viga.castShadow = true; portico.add(viga);
  for (const s of [-1, 1]) { const p = new T.Mesh(new T.BoxGeometry(0.4, 7.4, 0.4), metal); p.position.set((ancho / 2) * s, 2.7, 0); p.castShadow = true; portico.add(p); }
  portico.position.set(pista.x[0], pista.y[0], pista.z[0]); portico.rotation.y = pista.yaw[0]; grupo.add(portico);

  let reloj = 0;
  return {
    grupo, letreros,
    animar(dt, auto) {
      reloj += dt;
      telas.forEach((f, i) => { f.rotation.y = Math.sin(reloj * 2.1 + i) * 0.4; });
      for (const l of letreros) { if (l.d.caido && l.cae < 1) { l.cae = Math.min(1, l.cae + dt * 2.6); parar(l); } else if (!l.d.caido && l.cae) { l.cae = 0; parar(l); } }
      let cambia = false;
      gente.forEach((p, i) => {
        const dx = auto.x - p.x, dz = auto.z - p.z, d = Math.hypot(dx, dz); if (d > 130 && p.huye < 0.01) return;
        const viene = d < 45 && -(auto.vx * dx + auto.vz * dz) / Math.max(d, 1) > 3 && Math.abs(dx * auto.vz - dz * auto.vx) / Math.max(auto.rapidez, 1) < 5; cambia = true;
        p.huye = limitar(p.huye + dt * (viene || d < 7 ? 1.6 : -0.35), 0, 1); const salto = d < 90 ? Math.abs(Math.sin(reloj * 5 + p.fase)) * 0.22 * (1 - p.huye) : 0;
        o.position.set(p.x - Math.sin(p.giro) * p.huye * 6, 0, p.z - Math.cos(p.giro) * p.huye * 6); o.position.y = mezclar(p.y, pista.altura(o.position.x, o.position.z), p.huye) + salto; o.rotation.set(0, p.giro + (p.huye > 0.1 ? 3.14 : 0), 0); o.scale.setScalar(0.92 + (p.fase % 1) * 0.16); o.updateMatrix(); masa.setMatrixAt(i, o.matrix);
      });
      if (cambia) masa.instanceMatrix.needsUpdate = true;
    },
    iniciar() { gente.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.giro, 0); o.scale.setScalar(1); o.updateMatrix(); masa.setMatrixAt(i, o.matrix); }); masa.instanceMatrix.needsUpdate = true; },
  };
}
