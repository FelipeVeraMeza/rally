// Dibujo del escenario: terreno, camino, bosque, carteles, cielo y luz.
import * as T from '../../lib/three.module.js';
import { MITAD_RUTA, MUNDO } from './pista.js';
import { azar, relieve, suave } from './util.js';

const LETRA = '"Bahnschrift", "Arial Narrow", "Roboto Condensed", sans-serif';
export const COLOR_NIEBLA = '#d9d3c0';

function lienzo(ancho, alto) { const c = document.createElement('canvas'); c.width = ancho; c.height = alto; return [c, c.getContext('2d')]; }

function texturaTerreno(pista, lado) {
  const [c, g] = lienzo(lado, lado), e = lado / MUNDO;
  const [m, mg] = lienzo(256, 256), img = mg.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const a = relieve(i / 14, j / 14), b = relieve(i / 5 + 90, j / 5 + 30, 2), k = (j * 256 + i) * 4;
    img.data[k] = 92 + a * 72 + b * 14; img.data[k + 1] = 112 + a * 38 + b * 16; img.data[k + 2] = 52 + a * 24; img.data[k + 3] = 255;
  }
  mg.putImageData(img, 0, 0);
  g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, lado, lado);
  g.lineJoin = g.lineCap = 'round';
  const trazo = (corrimiento, ancho, color) => {
    g.beginPath();
    for (let i = 0; i <= pista.n; i += 2) {
      const q = i % pista.n;
      g.lineTo((pista.x[q] - Math.cos(pista.yaw[q]) * corrimiento + MUNDO / 2) * e, (pista.z[q] + Math.sin(pista.yaw[q]) * corrimiento + MUNDO / 2) * e);
    }
    g.closePath(); g.strokeStyle = color; g.lineWidth = ancho * e; g.stroke();
  };
  const A = MITAD_RUTA * 2;
  trazo(0, A + 5, 'rgba(150,122,76,.35)'); trazo(0, A + 2, 'rgba(140,104,64,.65)');
  trazo(0, A, '#a87b4d'); trazo(0, A - 3, '#b58756');
  for (const s of [-1, 1]) { trazo(s * 1.7, 1.5, 'rgba(112,76,44,.35)'); trazo(s * 1.7, 0.7, 'rgba(92,60,34,.4)'); }
  // Piedritas y manchas
  const r = azar(5);
  for (let i = 0; i < pista.n * 5; i++) {
    const q = Math.floor(r() * pista.n), d = (r() - 0.5) * (A + 2);
    g.fillStyle = r() < 0.5 ? 'rgba(80,54,32,.3)' : 'rgba(222,192,148,.32)';
    g.beginPath();
    g.arc((pista.x[q] - Math.cos(pista.yaw[q]) * d + MUNDO / 2) * e, (pista.z[q] + Math.sin(pista.yaw[q]) * d + MUNDO / 2) * e, (0.1 + r() * 0.35) * e, 0, 7);
    g.fill();
  }
  // Linea de largada a cuadros
  g.save(); g.translate((pista.x[0] + MUNDO / 2) * e, (pista.z[0] + MUNDO / 2) * e); g.rotate(-pista.yaw[0]);
  const q = A / 12;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#1a1a1a' : '#f2eee2'; g.fillRect((i - 6) * q * e, (j - 1) * q * e, q * e + 0.5, q * e + 0.5); }
  g.restore();
  const t = new T.CanvasTexture(c);
  t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

function texturaDetalle() {
  const [c, g] = lienzo(256, 256), img = g.createImageData(256, 256), r = azar(11);
  for (let i = 0; i < 256 * 256; i++) { const v = 128 + (r() - 0.5) * 150; img.data.set([v, v, v, 255], i * 4); }
  g.putImageData(img, 0, 0); g.globalAlpha = 0.5; g.drawImage(c, 1, 1); g.drawImage(c, -1, 0);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}

function crearTerreno(pista, renderer) {
  const { lado, paso, alturas } = pista, total = lado * lado;
  const pos = new Float32Array(total * 3), uv = new Float32Array(total * 2), color = new Float32Array(total * 3);
  for (let j = 0; j < lado; j++) for (let k = 0; k < lado; k++) {
    const i = j * lado + k;
    pos.set([k * paso - MUNDO / 2, alturas[i], j * paso - MUNDO / 2], i * 3);
    uv.set([k / (lado - 1), j / (lado - 1)], i * 2);
  }
  const indices = new Uint32Array((lado - 1) ** 2 * 6);
  let q = 0;
  for (let j = 0; j < lado - 1; j++) for (let k = 0; k < lado - 1; k++) {
    const a = j * lado + k, b = a + 1, c = a + lado, d = c + 1;
    indices.set([a, c, b, b, c, d], q); q += 6;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geo.setIndex(new T.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  for (let i = 0; i < total; i++) {
    const roca = suave(0.12, 0.35, 1 - n.getY(i)), alto = suave(45, 95, pos[i * 3 + 1]);
    color.set([1 + roca * 0.25 + alto * 0.5, 1 - roca * 0.08 + alto * 0.45, 1 + roca * 0.45 + alto * 1.0], i * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(color, 3));
  const mat = new T.MeshLambertMaterial({ map: texturaTerreno(pista, Math.min(4096, renderer.capabilities.maxTextureSize)), vertexColors: true });
  const detalle = { value: texturaDetalle() };
  mat.onBeforeCompile = (s) => {
    s.uniforms.detalle = detalle;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D detalle;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb *= 0.62 + 0.42 * texture2D(detalle, vMapUv * 130.0).r + 0.34 * texture2D(detalle, vMapUv * 23.0).r;`);
  };
  const malla = new T.Mesh(geo, mat); malla.receiveShadow = true; return malla;
}

// Une varias geometrias en una, cada parte con su color.
function unir(partes) {
  const p = [], n = [], c = [];
  for (const [geo, color] of partes) {
    const g = geo.index ? geo.toNonIndexed() : geo, k = new T.Color(color);
    p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) c.push(k.r, k.g, k.b);
  }
  const r = new T.BufferGeometry();
  r.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  r.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  r.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return r;
}

function crearBosque({ arboles, rocas }) {
  const cono = (radio, alto, y) => new T.ConeGeometry(radio, alto, 7).translate(0, y, 0);
  const tronco = (alto) => new T.CylinderGeometry(0.16, 0.26, alto, 6).translate(0, alto / 2 - 0.3, 0);
  const copa = (radio, x, y, z) => new T.IcosahedronGeometry(radio, 0).translate(x, y, z);
  const pino = unir([[tronco(2), '#5b4230'], [cono(1.9, 3, 2.7), '#ffffff'], [cono(1.5, 2.6, 4.3), '#ffffff'], [cono(1, 2.3, 5.9), '#ffffff']]);
  const frondoso = unir([[tronco(2.8), '#6b523b'], [copa(1.6, 0, 3.7, 0), '#ffffff'], [copa(1.15, 1, 3.1, 0.4), '#ffffff'], [copa(1.1, -0.8, 3.2, -0.6), '#ffffff']]);
  const mat = () => new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const grupo = new T.Group(), o = new T.Object3D(), color = new T.Color();
  const poner = (geo, lista, pintar) => {
    const m = new T.InstancedMesh(geo, mat(), lista.length);
    lista.forEach((a, i) => {
      o.position.set(a.x, a.y - 0.15, a.z); o.rotation.set(0, a.giro, 0); o.scale.setScalar(a.s); o.updateMatrix();
      m.setMatrixAt(i, o.matrix); m.setColorAt(i, pintar(a));
    });
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; grupo.add(m);
  };
  poner(pino, arboles.filter((a) => a.tono < 0.66), (a) => color.setHSL(0.31 + a.tono * 0.08, 0.36, 0.2 + a.tono * 0.12));
  poner(frondoso, arboles.filter((a) => a.tono >= 0.66), (a) => color.setHSL(0.07 + (a.tono - 0.66) * 0.28, 0.6, 0.42));
  poner(unir([[new T.IcosahedronGeometry(1, 0).scale(1, 0.75, 1.1), '#8d877c']]), rocas, () => color.set('#ffffff'));
  return grupo;
}

function textura(ancho, alto, dibujar) {
  const [c, g] = lienzo(ancho, alto); dibujar(g);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

function crearCarteles(pista) {
  const grupo = new T.Group();
  const flecha = (derecha) => textura(128, 128, (g) => {
    g.fillStyle = '#ffc91f'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#15181c'; g.lineWidth = 24; g.beginPath();
    const s = derecha ? 1 : -1;
    g.moveTo(64 - 22 * s, 20); g.lineTo(64 + 24 * s, 64); g.lineTo(64 - 22 * s, 108); g.stroke();
  });
  const poste = new T.MeshLambertMaterial({ color: '#4a4038' });
  const mats = { true: new T.MeshLambertMaterial({ map: flecha(true) }), false: new T.MeshLambertMaterial({ map: flecha(false) }) };
  for (const q of pista.notas) {
    if (q.grado > 3) continue;
    for (const f of [0.3, 0.55, 0.8]) {
      const i = pista.mod(Math.round(q.indice + q.largo * f)), mira = pista.mod(i - 24);
      const d = (MITAD_RUTA + 2.2) * (q.derecha ? -1 : 1);
      const x = pista.x[i] - Math.cos(pista.yaw[i]) * d, z = pista.z[i] + Math.sin(pista.yaw[i]) * d;
      const c = new T.Group();
      const placa = new T.Mesh(new T.BoxGeometry(1.15, 1.15, 0.06), [poste, poste, poste, poste, mats[q.derecha], poste]);
      placa.position.y = 1.35; placa.castShadow = true;
      const palo = new T.Mesh(new T.BoxGeometry(0.1, 1.2, 0.08), poste); palo.position.set(0, 0.4, -0.06);
      c.add(placa, palo); c.position.set(x, pista.altura(x, z), z);
      c.rotation.y = Math.atan2(pista.x[mira] - x, pista.z[mira] - z); grupo.add(c);
    }
  }
  // Portico de largada y meta
  const ancho = MITAD_RUTA * 2 + 4.6, portico = new T.Group();
  const lona = textura(1024, 128, (g) => {
    g.fillStyle = '#1d4fd8'; g.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#15181c' : '#f4f1e8'; g.fillRect(i * 32, j * 32, 32, 32); g.fillRect(896 + i * 32, j * 32, 32, 32); }
    g.fillStyle = '#f4f1e8'; g.font = `900 92px ${LETRA}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LARGADA · META', 512, 70);
  });
  const metal = new T.MeshLambertMaterial({ color: '#e8e4d8' }), mLona = new T.MeshLambertMaterial({ map: lona });
  const viga = new T.Mesh(new T.BoxGeometry(ancho, 1.55, 0.35), [metal, metal, metal, metal, mLona, mLona]);
  viga.position.y = 5.6; viga.castShadow = true; portico.add(viga);
  const postes = [];
  for (const s of [-1, 1]) {
    const p = new T.Mesh(new T.BoxGeometry(0.4, 7.4, 0.4), metal);
    p.position.set((ancho / 2) * s, 2.7, 0); p.castShadow = true; portico.add(p);
    postes.push({ x: pista.x[0] + Math.cos(pista.yaw[0]) * (ancho / 2) * s, z: pista.z[0] - Math.sin(pista.yaw[0]) * (ancho / 2) * s, r: 0.3 });
  }
  portico.position.set(pista.x[0], pista.y[0], pista.z[0]); portico.rotation.y = pista.yaw[0]; grupo.add(portico);
  return { grupo, postes };
}

function crearCielo() {
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { sol: { value: new T.Vector3(-0.55, 0.48, 0.45).normalize() } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform vec3 sol;
      void main(){ vec3 v = normalize(d); float h = clamp(v.y, 0.0, 1.0);
        vec3 c = mix(vec3(0.69, 0.65, 0.53), vec3(0.33, 0.52, 0.68), smoothstep(0.0, 0.28, h));
        c = mix(c, vec3(0.10, 0.25, 0.48), smoothstep(0.2, 0.9, h));
        float s = max(dot(v, sol), 0.0);
        c += vec3(1.0, 0.75, 0.42) * (pow(s, 12.0) * 0.22 + pow(s, 900.0) * 3.0);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new T.Mesh(new T.SphereGeometry(900, 32, 16), mat); m.frustumCulled = false; m.renderOrder = -1; return m;
}

export function crearMundo(pista, decorado, renderer) {
  const escena = new T.Scene();
  escena.fog = new T.Fog(COLOR_NIEBLA, 90, 520);
  const cielo = crearCielo(), carteles = crearCarteles(pista);
  escena.add(cielo, crearTerreno(pista, renderer), crearBosque(decorado), carteles.grupo);
  escena.add(new T.HemisphereLight('#bcd3ea', '#7d6a48', 1.5));
  const sol = new T.DirectionalLight('#ffe2b4', 3.1);
  sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.05;
  Object.assign(sol.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 10, far: 260 });
  escena.add(sol, sol.target);
  return {
    escena, postes: carteles.postes,
    seguir(p, camara) {
      cielo.position.copy(camara.position);
      // Se mueve a saltos para que las sombras no tiemblen.
      const x = Math.round(p.x / 4) * 4, y = Math.round(p.y / 4) * 4, z = Math.round(p.z / 4) * 4;
      sol.target.position.set(x, y, z); sol.position.set(x - 66, y + 58, z + 54);
    },
  };
}
