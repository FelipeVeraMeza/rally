// Modelo del auto hecho con cajas. Es el lugar para cambiarlo despues por un modelo .glb:
// lo unico que usa el juego es { grupo, ruedas, ejes, luzFreno }. Ruedas en orden: delantera izq., der., trasera izq., der.
import * as T from '../lib/three.module.js';

function texturaPuerta() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#15181c'; g.font = '900 92px "Bahnschrift", "Arial Narrow", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('7', 64, 70);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export function crearModeloAuto() {
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, ...extra });
  const azul = mat('#1d4fd8', { roughness: 0.32 }), blanco = mat('#f4f1e8'), negro = mat('#15181c', { roughness: 0.8 });
  const vidrio = mat('#1b2a36', { roughness: 0.12, metalness: 0.5 }), amarillo = mat('#ffc91f');
  const faro = mat('#fffbe6', { emissive: '#fff3c0', emissiveIntensity: 0.9 });
  const luzFreno = mat('#8f1010', { emissive: '#ff2010', emissiveIntensity: 0.15 });

  const grupo = new T.Group(), carroceria = new T.Group();
  grupo.add(carroceria);
  const caja = (m, ancho, alto, largo, x, y, z, rx = 0) => {
    const o = new T.Mesh(new T.BoxGeometry(ancho, alto, largo), m);
    o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; carroceria.add(o); return o;
  };
  // Prisma de perfil lateral: puntos [z, y].
  const perfil = (m, puntos, ancho) => {
    const f = new T.Shape(puntos.map(([a, b]) => new T.Vector2(a, b)));
    const geo = new T.ExtrudeGeometry(f, { depth: ancho, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
    geo.translate(0, 0, -ancho / 2); geo.rotateY(-Math.PI / 2);
    const o = new T.Mesh(geo, m); o.castShadow = true; carroceria.add(o); return o;
  };
  perfil(azul, [[-1.95, 0.42], [2.0, 0.38], [2.02, 0.66], [1.85, 0.8], [0.85, 0.96], [-1.75, 1.0], [-1.97, 0.9]], 1.66);
  perfil(vidrio, [[-1.55, 0.98], [0.92, 0.94], [0.2, 1.44], [-1.1, 1.46]], 1.36);
  caja(blanco, 1.38, 0.07, 1.3, 0, 1.5, -0.45);
  caja(azul, 0.44, 0.14, 0.42, 0, 1.58, -0.25);
  caja(blanco, 0.42, 0.03, 1.02, 0, 0.93, 1.35, 0.14);
  caja(negro, 1.8, 0.16, 0.24, 0, 0.36, 1.98);
  caja(negro, 1.8, 0.2, 0.2, 0, 0.42, -1.98);
  caja(negro, 1.78, 0.1, 2.3, 0, 0.36, 0);
  caja(amarillo, 1.8, 0.09, 1.5, 0, 0.56, -0.05);
  // Aleron
  caja(negro, 0.07, 0.38, 0.3, 0.6, 1.22, -1.72); caja(negro, 0.07, 0.38, 0.3, -0.6, 1.22, -1.72);
  caja(amarillo, 1.68, 0.06, 0.44, 0, 1.43, -1.78, 0.12);
  // Luces
  for (const s of [-1, 1]) {
    caja(faro, 0.36, 0.15, 0.08, 0.62 * s, 0.68, 2.05);
    caja(luzFreno, 0.36, 0.15, 0.06, 0.62 * s, 0.8, -2.03);
    const puerta = new T.Mesh(new T.PlaneGeometry(0.5, 0.36), new T.MeshStandardMaterial({ map: texturaPuerta(), roughness: 0.5 }));
    puerta.position.set(0.9 * s, 0.76, -0.1); puerta.rotation.y = (Math.PI / 2) * s; carroceria.add(puerta);
    const f = new T.Mesh(new T.CylinderGeometry(0.13, 0.11, 0.1, 14), faro);
    f.rotation.x = Math.PI / 2; f.position.set(0.24 * s, 0.58, 2.06); carroceria.add(f);
    caja(negro, 0.5, 0.36, 0.03, 0.62 * s, 0.24, -1.5);
  }
  // Ruedas
  const goma = new T.CylinderGeometry(0.325, 0.325, 0.22, 20); goma.rotateZ(Math.PI / 2);
  const llanta = new T.CylinderGeometry(0.19, 0.19, 0.235, 6); llanta.rotateZ(Math.PI / 2);
  const ruedas = [], ejes = [];
  for (const [x, z] of [[0.81, 1.28], [-0.81, 1.28], [0.81, -1.28], [-0.81, -1.28]]) {
    const eje = new T.Group(), rueda = new T.Group();
    const g = new T.Mesh(goma, negro); g.castShadow = true;
    rueda.add(g, new T.Mesh(llanta, blanco));
    eje.position.set(x, 0.325, z); eje.add(rueda); grupo.add(eje);
    ruedas.push(rueda); ejes.push(eje);
  }
  return { grupo, carroceria, ruedas, ejes, luzFreno };
}
