// Los tramos del juego. Los puntos (x, z) son el trazado; si no hay puntos, se generan con la semilla.
import { azar } from './util.js';

export const TRAMOS_BASE = [
  { id: 'quebrada', nombre: 'Quebrada Seca', mundo: 800, mitad: 3.75, paisaje: 'pasto', superficie: [[0, 'ripio']], lomas: 4, baches: 10, vados: 1, hora: 'tarde',
    puntos: [[0, -250], [90, -255], [170, -225], [230, -160], [215, -85], [140, -60], [110, -5], [165, 45], [245, 70], [265, 150], [205, 220], [120, 215], [75, 150], [20, 110],
      [-40, 150], [-70, 230], [-150, 260], [-235, 215], [-250, 125], [-185, 70], [-110, 45], [-95, -25], [-160, -70], [-240, -100], [-255, -185], [-180, -245], [-90, -235]] },
  { id: 'costanera', nombre: 'Costanera', mundo: 900, mitad: 3.5, paisaje: 'pasto', superficie: [[0, 'asfalto']], lomas: 2, baches: 0, vados: 0, hora: 'manana', semilla: 155, radio: 265, onda: [0.2, 0.11] },
  { id: 'canelo', nombre: 'Bosque del Canelo', mundo: 900, mitad: 3.6, paisaje: 'pasto', superficie: [[0, 'barro'], [0.42, 'ripio'], [0.7, 'barro']], lomas: 3, baches: 16, vados: 2, hora: 'nublado', semilla: 155, radio: 265, onda: [0.22, 0.13] },
  { id: 'nevada', nombre: 'Paso Nevado', mundo: 900, mitad: 3.9, paisaje: 'nevado', superficie: [[0, 'nieve'], [0.55, 'hielo'], [0.63, 'nieve']], lomas: 3, baches: 0, vados: 0, hora: 'manana', semilla: 35, radio: 270, onda: [0.2, 0.1] },
  { id: 'salar', nombre: 'Ruta del Salar', mundo: 1700, mitad: 4, paisaje: 'desierto', superficie: [[0, 'arena'], [0.3, 'ripio'], [0.55, 'arena'], [0.8, 'ripio']], lomas: 7, baches: 22, vados: 0, hora: 'tarde', semilla: 142, radio: 620, onda: [0.2, 0.14] },
  { id: 'mixto', nombre: 'Cuesta Mixta', mundo: 1000, mitad: 3.6, paisaje: 'pasto', superficie: [[0, 'asfalto'], [0.35, 'ripio'], [0.72, 'asfalto']], lomas: 3, baches: 8, vados: 1, hora: 'tarde', semilla: 35, radio: 305, onda: [0.21, 0.12] },
];

// Circuito cerrado en estrella: el radio cambia con el angulo, asi nunca se cruza consigo mismo.
export function generarPuntos({ semilla, radio, onda }) {
  const r = azar(semilla * 7919 + 13), n = Math.round(radio / 9), ondas = [];
  for (const [ks, amp] of [[[2, 3, 4], onda[0]], [[5, 6, 7, 8, 9, 10, 11], onda[1]]]) for (const k of ks) ondas.push([k, (amp * (0.5 + r() * 0.8)) / Math.sqrt(ks.length), r() * 6.283]);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI; let m = 1; for (const [k, amp, f] of ondas) m += amp * Math.sin(k * a + f);
    return [Math.sin(a) * radio * m, -Math.cos(a) * radio * m];
  });
}
