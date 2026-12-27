// Trazado, relieve y notas de copiloto. Sin dependencias graficas pesadas: se puede probar con Node.
import { CatmullRomCurve3, Vector3 } from '../../lib/three.module.js';
import { angulo, limitar, mezclar, relieve, suave } from './util.js';

export const MUNDO = 800;       // lado del mapa, en metros
export const MITAD_RUTA = 5.5;  // mitad del ancho del camino
const CELDAS = 320;
const PASO = MUNDO / CELDAS;

// Para cambiar el circuito basta con mover estos puntos (x, z).
const PUNTOS = [
  [0, -250], [90, -255], [170, -225], [230, -160], [215, -85], [140, -60], [110, -5], [165, 45],
  [245, 70], [265, 150], [205, 220], [120, 215], [75, 150], [20, 110], [-40, 150], [-70, 230],
  [-150, 260], [-235, 215], [-250, 125], [-185, 70], [-110, 45], [-95, -25], [-160, -70],
  [-240, -100], [-255, -185], [-180, -245], [-90, -235],
];
// Lomas para saltar: fraccion del recorrido y altura en metros.
const LOMAS = [[0.045, 1.5], [0.335, 1.4], [0.60, 1.5], [0.86, 1.6]];

function alturaNatural(x, z) {
  const borde = suave(300, 400, Math.max(Math.abs(x), Math.abs(z)));
  return relieve(x / 130 + 40, z / 130 + 40) * 34 + borde * (25 + relieve(x / 60, z / 60) * 75);
}

export function crearPista() {
  const curva = new CatmullRomCurve3(PUNTOS.map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
  curva.arcLengthDivisions = 4000;
  const n = Math.floor(curva.getLength());
  const pts = curva.getSpacedPoints(n);
  const x = new Float64Array(n), z = new Float64Array(n), y = new Float64Array(n);
  const yaw = new Float64Array(n), curvatura = new Float64Array(n);
  const mod = (i) => ((i % n) + n) % n;
  for (let i = 0; i < n; i++) { x[i] = pts[i].x; z[i] = pts[i].z; }
  for (let i = 0; i < n; i++) {
    const a = mod(i - 1), b = mod(i + 1);
    yaw[i] = Math.atan2(x[b] - x[a], z[b] - z[a]);
  }
  // Curvatura media en 12 m. Positiva = derecha.
  for (let i = 0; i < n; i++) curvatura[i] = -angulo(yaw[mod(i + 6)] - yaw[mod(i - 6)]) / 12;

  const base = Array.from({ length: n }, (_, i) => alturaNatural(x[i], z[i]));
  for (let i = 0; i < n; i++) {
    let suma = 0;
    for (let k = -30; k <= 30; k++) suma += base[mod(i + k)];
    y[i] = suma / 61;
  }
  for (const [f, alto] of LOMAS) {
    const c = Math.round(f * n);
    for (let k = -30; k <= 30; k++) y[mod(c + k)] += alto * Math.exp(-(k * k) / (2 * 8 * 8));
  }

  // Mapa de alturas: exacto en el camino y fundido con el cerro hacia afuera.
  const lado = CELDAS + 1;
  const distancia = new Float32Array(lado * lado).fill(1e9);
  const cercano = new Int32Array(lado * lado).fill(-1);
  const alcance = Math.ceil(42 / PASO);
  for (let i = 0; i < n; i++) {
    const ci = Math.round((x[i] + MUNDO / 2) / PASO), cj = Math.round((z[i] + MUNDO / 2) / PASO);
    for (let j = Math.max(0, cj - alcance); j <= Math.min(CELDAS, cj + alcance); j++) {
      for (let k = Math.max(0, ci - alcance); k <= Math.min(CELDAS, ci + alcance); k++) {
        const d = Math.hypot(k * PASO - MUNDO / 2 - x[i], j * PASO - MUNDO / 2 - z[i]);
        const id = j * lado + k;
        if (d < distancia[id]) { distancia[id] = d; cercano[id] = i; }
      }
    }
  }
  const alturas = new Float32Array(lado * lado);
  for (let j = 0; j < lado; j++) {
    for (let k = 0; k < lado; k++) {
      const id = j * lado + k;
      const natural = alturaNatural(k * PASO - MUNDO / 2, j * PASO - MUNDO / 2);
      alturas[id] = cercano[id] < 0 ? natural
        : mezclar(y[cercano[id]], natural, suave(MITAD_RUTA + 4, 40, distancia[id]));
    }
  }

  // Misma division en triangulos que la malla dibujada, para que el auto no flote ni se hunda.
  function altura(px, pz) {
    const gx = limitar((px + MUNDO / 2) / PASO, 0, CELDAS - 1e-6);
    const gz = limitar((pz + MUNDO / 2) / PASO, 0, CELDAS - 1e-6);
    const k = Math.floor(gx), j = Math.floor(gz), u = gx - k, v = gz - j;
    const a = alturas[j * lado + k], b = alturas[j * lado + k + 1];
    const c = alturas[(j + 1) * lado + k], d = alturas[(j + 1) * lado + k + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }

  // Punto del camino mas cercano. Busca cerca del anterior y, si se alejo, en todo el circuito.
  function ubicar(px, pz, previo = -1) {
    let mejor = -1, d2 = Infinity;
    const probar = (i) => {
      const q = (x[i] - px) ** 2 + (z[i] - pz) ** 2;
      if (q < d2) { d2 = q; mejor = i; }
    };
    if (previo >= 0) for (let k = -30; k <= 30; k++) probar(mod(previo + k));
    if (d2 > 25 * 25) for (let i = 0; i < n; i++) probar(i);
    return { indice: mejor, distancia: Math.sqrt(d2) };
  }

  const pista = { n, x, y, z, yaw, curvatura, alturas, lado, paso: PASO, altura, ubicar, mod };
  pista.notas = crearNotas(pista);
  return pista;
}

// Convierte las curvas en notas de rally: 1 = muy cerrada, 5 = casi recta.
function crearNotas({ n, curvatura, mod }) {
  const notas = [];
  const umbral = 1 / 110;
  let inicio = 0;
  while (Math.abs(curvatura[inicio]) > umbral) inicio++;
  for (let k = 0; k < n; k++) {
    const i = mod(inicio + k);
    if (Math.abs(curvatura[i]) <= umbral) continue;
    const signo = Math.sign(curvatura[i]);
    let largo = 0, maximo = 0;
    while (k + largo < n) {
      const c = curvatura[mod(i + largo)];
      if (Math.sign(c) !== signo || Math.abs(c) <= umbral) break;
      maximo = Math.max(maximo, Math.abs(c)); largo++;
    }
    const radio = 1 / maximo;
    const grado = radio < 25 ? 1 : radio < 38 ? 2 : radio < 52 ? 3 : radio < 75 ? 4 : 5;
    if (largo >= 8) notas.push({ indice: i, largo, grado, derecha: signo > 0 });
    k += largo;
  }
  return notas.sort((a, b) => a.indice - b.indice);
}
