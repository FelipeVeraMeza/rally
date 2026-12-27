// Que hay alrededor del camino y donde (datos puros; el dibujo esta en mundo.js).
import { azar, relieve } from './util.js';

export function crearDecorado(pista, densidad = 1) {
  const r = azar(2026 + (pista.def.semilla ?? 0)), arboles = [], rocas = [], carteles = [], publico = [], banderas = [], { mitad, mundo } = pista, desierto = pista.def.paisaje === 'desierto';
  const libre = (x, z, margen) => pista.lejania(x, z) > mitad + margen + 2 && pista.ubicar(x, z).distancia > mitad + margen;
  const lateral = (i, d) => [pista.x[i] + Math.cos(pista.yaw[i]) * d, pista.z[i] - Math.sin(pista.yaw[i]) * d]; // d > 0: izquierda
  const total = Math.round((desierto ? 500 : 1500) * densidad * (mundo / 800) ** 1.3);
  for (let i = 0; i < total * 7 && arboles.length < total; i++) {
    const x = (r() - 0.5) * (mundo - 30), z = (r() - 0.5) * (mundo - 30);
    if (relieve(x / 70 + 5, z / 70 + 5, 3) < 0.47 || pista.lejania(x, z) < mitad + 7 || !libre(x, z, 5)) continue;
    arboles.push({ x, z, y: pista.altura(x, z), s: 0.8 + r() * 0.9, giro: r() * 6.28, tono: r(), r: 0.55 });
  }
  // Hileras cerca del camino: dan sensacion de velocidad.
  for (let i = 0; i < pista.n; i += 9) {
    if (r() < 0.45) continue;
    const [x, z] = lateral(i, (r() < 0.5 ? -1 : 1) * (mitad + 5 + r() * 9));
    if (!libre(x, z, 4.5)) continue;
    if (r() < (desierto ? 0.35 : 0.72)) arboles.push({ x, z, y: pista.altura(x, z), s: 0.7 + r() * 0.7, giro: r() * 6.28, tono: r(), r: 0.55 });
    else { const s = 0.6 + r() * 1.1; rocas.push({ x, z, y: pista.altura(x, z), s, giro: r() * 6.28, r: s * 0.9, alto: s * 0.7 }); }
  }
  // Flechas en las curvas cerradas, por afuera. Se pueden botar.
  for (const q of pista.notas) {
    if (q.tipo !== 'curva' || q.grado > 3) continue;
    for (const f of [0.3, 0.55, 0.8]) {
      const i = pista.mod(Math.round(q.indice + q.largo * f)), mira = pista.mod(i - 24), [x, z] = lateral(i, (mitad + 2.4) * (q.derecha ? 1 : -1));
      carteles.push({ x, z, y: pista.altura(x, z), r: 0.35, alto: 1.9, blando: true, derecha: q.derecha, giro: Math.atan2(pista.x[mira] - x, pista.z[mira] - z) });
    }
    // Publico detras de una cinta, lejos del borde
    if (r() < 0.6) for (let k = 0; k < 9; k++) {
      const i = pista.mod(Math.round(q.indice + q.largo * (0.2 + 0.07 * k))), [x, z] = lateral(i, (mitad + 11 + r() * 2.5) * (q.derecha ? 1 : -1));
      if (libre(x, z, 9)) publico.push({ x, z, y: pista.altura(x, z), color: r(), fase: r() * 6.28, giro: pista.yaw[i] + (q.derecha ? -1 : 1) * 1.57 });
    }
  }
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const i = pista.mod(-24 + k * 8), [x, z] = lateral(i, s * (mitad + 3.4)); banderas.push({ x, z, y: pista.altura(x, z), color: k % 3 }); }
  return { arboles, rocas, carteles, publico, banderas };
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
