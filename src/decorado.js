// Posiciones de arboles y rocas (datos puros; el dibujo esta en mundo.js).
import { MITAD_RUTA, MUNDO } from './pista.js';
import { azar, relieve } from './util.js';

export function crearDecorado(pista) {
  const r = azar(2026), arboles = [], rocas = [];
  const libre = (x, z, margen) => pista.ubicar(x, z).distancia > MITAD_RUTA + margen;
  for (let i = 0; i < 9000 && arboles.length < 1500; i++) {
    const x = (r() - 0.5) * (MUNDO - 30), z = (r() - 0.5) * (MUNDO - 30);
    if (relieve(x / 70 + 5, z / 70 + 5, 3) < 0.47 || !libre(x, z, 5)) continue;
    arboles.push({ x, z, y: pista.altura(x, z), s: 0.8 + r() * 0.9, giro: r() * 6.28, tono: r(), r: 0.55 });
  }
  // Hileras cerca del camino: dan sensacion de velocidad.
  for (let i = 0; i < pista.n; i += 9) {
    if (r() < 0.45) continue;
    const lado = r() < 0.5 ? -1 : 1, d = MITAD_RUTA + 5 + r() * 9;
    const x = pista.x[i] - Math.cos(pista.yaw[i]) * d * lado, z = pista.z[i] + Math.sin(pista.yaw[i]) * d * lado;
    if (!libre(x, z, 4.5)) continue;
    if (r() < 0.72) arboles.push({ x, z, y: pista.altura(x, z), s: 0.7 + r() * 0.7, giro: r() * 6.28, tono: r(), r: 0.55 });
    else { const s = 0.6 + r() * 1.1; rocas.push({ x, z, y: pista.altura(x, z), s, giro: r() * 6.28, r: s * 0.9, alto: s * 0.7 }); }
  }
  return { arboles, rocas };
}

// Indice por zonas para revisar solo los obstaculos cercanos.
export function crearObstaculos(lista) {
  const T = 12, mapa = new Map(), clave = (i, j) => i * 4096 + j;
  for (const o of lista) {
    const k = clave(Math.floor(o.x / T) + 100, Math.floor(o.z / T) + 100);
    if (!mapa.has(k)) mapa.set(k, []);
    mapa.get(k).push(o);
  }
  return {
    lista,
    cerca(x, z) {
      const i = Math.floor(x / T) + 100, j = Math.floor(z / T) + 100, r = [];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const c = mapa.get(clave(i + a, j + b));
        if (c) r.push(...c);
      }
      return r;
    },
  };
}
