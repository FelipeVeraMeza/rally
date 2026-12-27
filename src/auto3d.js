// Modelo del auto hecho por codigo. Es el lugar para cambiarlo despues por un modelo .glb: el juego solo usa lo que
// devuelve crearModeloAuto. Ruedas en orden: delantera izq., der., trasera izq., der.
import * as T from '../lib/three.module.js';
import { LETRA, textura } from './texturas.js';
import { fundir } from './unir.js';
import { limitar } from './util.js';

export const COLORES = { azul: '#1d4fd8', rojo: '#c22a1c', verde: '#1f7a45', blanco: '#e9e7df', negro: '#22262c', naranja: '#e0661a' };

export function crearModeloAuto({ sombra = true } = {}) {
  const tierra = { value: 0 }, colorTierra = { value: new T.Color('#8a6238') };
  // Suciedad que sube desde abajo segun lo que se ha corrido
  const ensuciar = (m) => { m.onBeforeCompile = (s) => {
    s.uniforms.tierra = tierra; s.uniforms.colorTierra = colorTierra;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = (modelMatrix * vec4(position, 0.0)).xyz; vLocal = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLocal; uniform float tierra; uniform vec3 colorTierra;').replace('#include <color_fragment>', `#include <color_fragment>
      float mancha = fract(sin(dot(floor(vLocal * 34.0), vec3(12.98, 78.23, 37.7))) * 43758.5); float baja = tierra * clamp(1.25 - vLocal.y * 0.75 + (mancha - 0.5) * 0.5, 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, colorTierra, clamp(baja, 0.0, 0.88));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.95, clamp(baja, 0.0, 1.0));');
  }; return m; };
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...extra });
  const pintura = ensuciar(mat('#1d4fd8', { roughness: 0.28, metalness: 0.25 })), blanco = ensuciar(mat('#f4f1e8', { roughness: 0.35 })), negro = ensuciar(mat('#15181c', { roughness: 0.8 })), amarillo = ensuciar(mat('#ffc91f', { roughness: 0.35 }));
  const vidrio = mat('#10171d', { roughness: 0.06, metalness: 0.6, transparent: true, opacity: 0.78 }), faro = mat('#fffbe6', { emissive: '#fff3c0', emissiveIntensity: 0.4 }), luzFreno = mat('#8f1010', { emissive: '#ff2010', emissiveIntensity: 0.15 }), oscuro = mat('#1c1f24', { roughness: 0.9 }), acero = mat('#9a9da1', { metalness: 0.8, roughness: 0.4 });
  const grupo = new T.Group(), carroceria = new T.Group(), dentro = new T.Group(); grupo.add(carroceria, dentro);
  const poner = (geo, m, x, y, z, rx = 0, padre = carroceria) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = sombra; padre.add(o); return o; };
  const caja = (m, an, al, la, x, y, z, rx = 0, padre) => poner(new T.BoxGeometry(an, al, la), m, x, y, z, rx, padre);
  // Prisma de perfil lateral: puntos [z, y]. Se subdivide para poder abollarlo.
  const perfil = (m, puntos, ancho, pisos = 6) => {
    const geo = new T.ExtrudeGeometry(new T.Shape(puntos.map(([a, b]) => new T.Vector2(a, b))), { depth: ancho, steps: pisos, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 });
    geo.translate(0, 0, -ancho / 2); geo.rotateY(-Math.PI / 2); return poner(geo, m, 0, 0, 0);
  };
  const largo = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  perfil(pintura, [...largo([-1.95, 0.42], [2.0, 0.38], 12), [2.05, 0.52], [2.02, 0.68], [1.85, 0.81], ...largo([1.7, 0.84], [0.85, 0.97], 4), ...largo([0.6, 0.97], [-1.75, 1.0], 8), [-1.97, 0.9], [-2.0, 0.65]], 1.66);
  perfil(vidrio, [[-1.55, 0.98], [0.92, 0.94], [0.2, 1.44], [-1.1, 1.46]], 1.36, 1);
  // Pilares y techo
  for (const s of [-1, 1]) { const p = caja(pintura, 0.07, 0.07, 0.92, 0.7 * s, 1.2, 0.55, 0.61); p.rotation.z = -0.12 * s; caja(pintura, 0.06, 0.52, 0.12, 0.71 * s, 1.2, -0.42).rotation.z = -0.1 * s; const q = caja(pintura, 0.07, 0.07, 0.72, 0.7 * s, 1.21, -1.34, -0.8); q.rotation.z = -0.12 * s; }
  caja(blanco, 1.4, 0.06, 1.34, 0, 1.5, -0.45); caja(pintura, 0.44, 0.13, 0.42, 0, 1.58, -0.25);
  caja(blanco, 0.42, 0.03, 1.02, 0, 0.945, 1.3, 0.15); caja(negro, 1.8, 0.16, 0.24, 0, 0.36, 1.98); caja(negro, 1.8, 0.2, 0.2, 0, 0.42, -1.98); caja(negro, 1.78, 0.1, 2.3, 0, 0.36, 0); caja(amarillo, 1.8, 0.09, 1.5, 0, 0.56, -0.05);
  caja(negro, 1.1, 0.14, 0.05, 0, 0.58, 2.06); caja(acero, 1.3, 0.05, 0.3, 0, 0.26, 1.95);
  // Pasarruedas, espejos y aleron
  for (const s of [-1, 1]) { for (const z of [1.28, -1.28]) { const g = new T.TorusGeometry(0.39, 0.05, 6, 14, Math.PI); g.rotateY(Math.PI / 2); poner(g, negro, 0.85 * s, 0.38, z); } caja(pintura, 0.18, 0.12, 0.1, 0.9 * s, 1.03, 0.62); caja(negro, 0.07, 0.38, 0.3, 0.6 * s, 1.22, -1.72); }
  caja(amarillo, 1.68, 0.05, 0.44, 0, 1.43, -1.78, 0.12); for (const s of [-1, 1]) caja(negro, 0.04, 0.22, 0.5, 0.85 * s, 1.42, -1.78);
  const puertas = new T.MeshStandardMaterial({ roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }); ensuciar(puertas);
  for (const s of [-1, 1]) {
    caja(faro, 0.36, 0.15, 0.08, 0.62 * s, 0.68, 2.05); caja(luzFreno, 0.36, 0.15, 0.06, 0.62 * s, 0.8, -2.03);
    const p = new T.Mesh(new T.PlaneGeometry(0.5, 0.36), puertas); p.position.set(0.9 * s, 0.76, -0.1); p.rotation.y = (Math.PI / 2) * s; carroceria.add(p);
    const f = new T.Mesh(new T.CylinderGeometry(0.13, 0.11, 0.1, 14), faro); f.rotation.x = Math.PI / 2; f.position.set(0.24 * s, 0.58, 2.08); carroceria.add(f); caja(negro, 0.5, 0.36, 0.03, 0.62 * s, 0.24, -1.5);
  }
  poner(new T.CylinderGeometry(0.045, 0.045, 0.2, 10).rotateX(Math.PI / 2), acero, 0.55, 0.32, -2.08);
  // Cabina: tablero, volante a la izquierda, asientos y jaula. Solo se ve desde adentro o por los vidrios.
  caja(oscuro, 1.56, 0.03, 2.36, 0, 1.055, -0.36, 0, dentro); caja(oscuro, 1.4, 0.12, 0.42, 0, 1.06, 0.56, 0.05, dentro); caja(oscuro, 0.4, 0.06, 0.2, 0.34, 1.135, 0.5, 0.1, dentro); const pantalla = caja(mat('#0c0f12', { emissive: '#ffb21f', emissiveIntensity: 0.35 }), 0.2, 0.05, 0.02, 0.34, 1.135, 0.39, -0.3, dentro);
  const volante = new T.Group(), aro = new T.Mesh(new T.TorusGeometry(0.165, 0.017, 8, 28), oscuro); volante.add(aro); for (const a of [0, 2.1, 4.2]) { const r = new T.Mesh(new T.BoxGeometry(0.028, 0.16, 0.012), acero); r.position.set(Math.sin(a) * 0.08, -Math.cos(a) * 0.08, 0); r.rotation.z = a; volante.add(r); } const marca = new T.Mesh(new T.BoxGeometry(0.035, 0.04, 0.04), amarillo); marca.position.y = 0.165; volante.add(marca);
  const base = new T.Group(); base.position.set(0.34, 1.06, 0.2); base.rotation.x = 0.35; base.add(volante); dentro.add(base);
  for (const s of [-1, 1]) { caja(oscuro, 0.46, 0.7, 0.14, 0.34 * s, 0.86, -0.55, -0.2, dentro); caja(oscuro, 0.46, 0.12, 0.48, 0.34 * s, 0.56, -0.3, 0, dentro); caja(acero, 0.035, 0.035, 0.95, 0.62 * s, 1.19, 0.52, 0.61, dentro); }
  // Ruedas
  const goma = new T.CylinderGeometry(0.325, 0.325, 0.22, 24); goma.rotateZ(Math.PI / 2); const taco = new T.TorusGeometry(0.31, 0.025, 6, 24); taco.rotateY(Math.PI / 2);
  const plato = new T.CylinderGeometry(0.19, 0.19, 0.225, 16); plato.rotateZ(Math.PI / 2); const disco = new T.CylinderGeometry(0.15, 0.15, 0.03, 18); disco.rotateZ(Math.PI / 2); const calor = mat('#5a5a5a', { metalness: 0.7, emissive: '#ff4a10', emissiveIntensity: 0 });
  const ruedas = [], ejes = [], llantas = mat('#f4f1e8', { roughness: 0.4, metalness: 0.3 }), hueco = mat('#0c0d0f', { roughness: 0.9 });
  for (const [x, z] of [[0.81, 1.28], [-0.81, 1.28], [0.81, -1.28], [-0.81, -1.28]]) {
    const eje = new T.Group(), rueda = new T.Group(), s = Math.sign(x), g = new T.Mesh(goma, negro); g.castShadow = sombra; rueda.add(g); for (const k of [-0.075, 0, 0.075]) { const q = new T.Mesh(taco, negro); q.position.x = k; rueda.add(q); }
    const p = new T.Mesh(plato, hueco); rueda.add(p); for (let k = 0; k < 6; k++) { const r = new T.Mesh(new T.BoxGeometry(0.03, 0.17, 0.045), llantas); r.position.set(0.105 * s, Math.cos(k * 1.047) * 0.095, Math.sin(k * 1.047) * 0.095); r.rotation.x = k * 1.047; rueda.add(r); } const a = new T.Mesh(new T.TorusGeometry(0.19, 0.018, 6, 20).rotateY(Math.PI / 2), llantas); a.position.x = 0.1 * s; rueda.add(a);
    const d = new T.Mesh(disco, calor); d.position.x = -0.02 * s; eje.position.set(x, 0.325, z); eje.add(rueda, d); grupo.add(eje); ruedas.push(rueda); ejes.push(eje);
  }
  // Cada grupo quieto queda en una malla por material. Las que se abollan son la pintura, el techo y los parachoques.
  const partes = fundir(carroceria), abollables = [pintura, blanco, negro, amarillo].map((m) => partes.get(m)).filter(Boolean); fundir(dentro); fundir(volante); ruedas.forEach((r) => fundir(r));
  const original = abollables.map((o) => o.geometry.attributes.position.array.slice()); let sucio = 0, dorsalActual = '';
  return {
    grupo, carroceria, dentro, ruedas, ejes, luzFreno, faro, volante, pantalla, calor,
    pintar(color, dorsal) {
      pintura.color.set(COLORES[color] ?? COLORES.azul); if (dorsalActual === `${dorsal}`) return; dorsalActual = `${dorsal}`; puertas.map?.dispose();
      puertas.map = textura(128, 96, (g) => { g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 128, 96); g.fillStyle = '#15181c'; g.font = `900 78px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(dorsal, 64, 52); }); puertas.needsUpdate = true;
    },
    // Hunde la chapa cerca del golpe. x, z en ejes del auto.
    abollar(x, z, fuerza) {
      const radio = 0.45 + fuerza * 0.6, hondo = 0.06 + fuerza * 0.24;
      for (const o of abollables) {
        const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const px = p.getX(i) + o.position.x, py = p.getY(i) + o.position.y, pz = p.getZ(i) + o.position.z, d = Math.hypot(px - x, (py - 0.65) * 0.7, pz - z); if (d >= radio) continue; const k = hondo * (1 - d / radio) ** 1.5 * (0.7 + 0.6 * Math.abs(Math.sin(px * 31 + pz * 17 + py * 11))), m = 1 / Math.max(0.2, Math.hypot(x, z)); p.setXYZ(i, p.getX(i) - x * m * k, p.getY(i) - k * 0.15, p.getZ(i) - z * m * k); }
        p.needsUpdate = true; o.geometry.computeVertexNormals();
      }
    },
    enderezar() { abollables.forEach((o, i) => { o.geometry.attributes.position.array.set(original[i]); o.geometry.attributes.position.needsUpdate = true; o.geometry.computeVertexNormals(); }); },
    ensuciar(cuanto, color) { sucio = limitar(sucio + cuanto, 0, 0.85); tierra.value = sucio; if (color && cuanto > 0) colorTierra.value.lerp(new T.Color().setRGB(...color, T.SRGBColorSpace), Math.min(1, cuanto * 6)); },
    lavar() { sucio = tierra.value = 0; }, get suciedad() { return sucio; },
    luces(si) { faro.emissiveIntensity = si ? 6 : 0.4; },
  };
}

// Fantasma: la misma silueta, transparente y sin sombra.
export function crearFantasma() {
  const m = crearModeloAuto({ sombra: false }), mat = new T.MeshBasicMaterial({ color: '#bfe3ff', transparent: true, opacity: 0.2, depthWrite: false });
  m.dentro.visible = false; m.grupo.traverse((o) => { if (o.isMesh) o.material = mat; }); return m;
}
