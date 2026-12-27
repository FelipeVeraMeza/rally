// Trazado, relieve y notas de copiloto. Sin dependencias graficas pesadas: se puede probar con Node.
import { CatmullRomCurve3, Vector3 } from '../lib/three.module.js';
import { angulo, limitar, mezclar, relieve, suave } from './util.js';

export const MUNDO = 800;       // lado del mapa, en metros
export const MITAD_RUTA = 3.75;  // mitad del ancho del camino
const CELDAS = 320;
const PASO = MUNDO / CELDAS;

// Para cambiar el circuito basta con mover estos puntos (x, z).
const PUNTOS = [
  [0, -250], [90, -255], [170, -225], [230, -160], [215, -85], [140, -60], [110, -5], [165, 45],
  [245, 70], [265, 150], [205, 220], [120, 215], [75, 150], [20, 110], [-40, 150], [-70, 230],
  [-150, 260], [-235, 215], [-250, 125], [-185, 70], [-110, 45], [-95, -25], [-160, -70],
  [-240, -100], [-255, -185], [-180, -245], [-90, -235],
];
// Lomas: cuantas y su altura. Se ubican solas en los tramos mas rectos, lejos entre si.
// Con esta forma el auto despega desde unos 95 km/h, como en una loma real de rally.
const LOMAS = 4, ALTO_LOMA = 1.35, LARGO_LOMA = 10;

function alturaNatural(x, z) {
  const borde = suave(300, 400, Math.max(Math.abs(x), Math.abs(z)));
  return relieve(x / 130 + 40, z / 130 + 40) * 34 + borde * (25 + relieve(x / 60, z / 60) * 75);
}

function ubicarLomas(curvatura, mod) {
  const n = curvatura.length, puntaje = [];
  for (let i = 0; i < n; i += 5) {
    let peor = 0;
    for (let k = -25; k <= 65; k += 3) peor = Math.max(peor, Math.abs(curvatura[mod(i + k)])); // el aterrizaje importa mas
    if (i > 60 && i < n - 60) puntaje.push([peor, i]);
  }
  const elegidas = [];
  for (const [, i] of puntaje.sort((a, b) => a[0] - b[0])) {
    if (elegidas.length < LOMAS && elegidas.every((j) => Math.min(Math.abs(i - j), n - Math.abs(i - j)) > 220)) elegidas.push(i);
  }
  return elegidas.sort((a, b) => a - b);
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
  const lomas = ubicarLomas(curvatura, mod);
  for (const c of lomas) for (let k = -45; k <= 45; k++) y[mod(c + k)] += ALTO_LOMA * Math.exp(-(k * k) / (2 * LARGO_LOMA ** 2));
  // Curvatura vertical en 10 m. Positiva = cresta: ahi el auto pierde peso.
  const cresta = new Float64Array(n);
  for (let i = 0; i < n; i++) cresta[i] = -(y[mod(i + 5)] - 2 * y[i] + y[mod(i - 5)]) / 25;

  // Mapa de alturas: exacto en el camino y fundido con el cerro hacia afuera.
  const lado = CELDAS + 1;
  const distancia = new Float32Array(lado * lado).fill(1e9), sobreRuta = new Float32Array(lado * lado);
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
  // Altura del camino en el punto exacto (no en la muestra mas cercana): evita escalones.
  for (let id = 0; id < lado * lado; id++) {
    const i = cercano[id]; if (i < 0) continue;
    const dx = (id % lado) * PASO - MUNDO / 2 - x[i], dz = Math.floor(id / lado) * PASO - MUNDO / 2 - z[i];
    const avance = limitar(dx * Math.sin(yaw[i]) + dz * Math.cos(yaw[i]), -1, 1);
    sobreRuta[id] = y[i] + (avance * (y[mod(i + 1)] - y[mod(i - 1)])) / 2;
  }
  const alturas = new Float32Array(lado * lado);
  for (let j = 0; j < lado; j++) {
    for (let k = 0; k < lado; k++) {
      const id = j * lado + k;
      const natural = alturaNatural(k * PASO - MUNDO / 2, j * PASO - MUNDO / 2);
      alturas[id] = cercano[id] < 0 ? natural
        : mezclar(sobreRuta[id], natural, suave(MITAD_RUTA + 4, 40, distancia[id]));
    }
  }

  // Superficie suave (bicubica) sobre la misma grilla que se dibuja: el auto no siente los triangulos.
  const cub = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  function altura(px, pz) {
    const gx = limitar((px + MUNDO / 2) / PASO, 1, CELDAS - 1.001), gz = limitar((pz + MUNDO / 2) / PASO, 1, CELDAS - 1.001);
    const k = Math.floor(gx), j = Math.floor(gz), u = gx - k, v = gz - j, o = (j - 1) * lado + k - 1, A = alturas;
    const fila = (q) => cub(A[q], A[q + 1], A[q + 2], A[q + 3], u);
    return cub(fila(o), fila(o + lado), fila(o + 2 * lado), fila(o + 3 * lado), v);
  }

  // Agarre, resistencia e irregularidad en un punto. La huella esta barrida y compacta; el borde, suelto.
  function superficie(px, pz, i, o) {
    let dx = px - x[i], dz = pz - z[i];
    const k = mod(i + Math.round(limitar(dx * Math.sin(yaw[i]) + dz * Math.cos(yaw[i]), -6, 6)));
    dx = px - x[k]; dz = pz - z[k];
    const d = Math.abs(dx * Math.cos(yaw[k]) - dz * Math.sin(yaw[k])), lejos = Math.hypot(dx, dz) > 30;
    const suelto = suave(1.3, 3.3, d), pasto = lejos ? 1 : suave(MITAD_RUTA - 0.1, MITAD_RUTA + 0.9, d);
    o.mu = mezclar(mezclar(0.8, 0.66, suelto), 0.48, pasto);
    o.rodadura = mezclar(mezclar(0.022, 0.034, suelto), 0.07, pasto);
    const aspero = mezclar(1 + suelto * 0.5, 2.6, pasto);
    o.relieve = aspero * ((relieve(px / 3.6, pz / 3.6, 1) - 0.5) * 0.034 + (relieve(px / 1.15 + 50, pz / 1.15, 1) - 0.5) * 0.013);
    return o;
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

  const pista = { n, x, y, z, yaw, curvatura, cresta, lomas, alturas, lado, paso: PASO, altura, superficie, ubicar, mod };
  pista.notas = crearNotas(pista);
  return pista;
}

// Actualiza en que parte del circuito esta el auto.
export function situar(auto, pista) {
  const u = pista.ubicar(auto.x, auto.z, auto.indice);
  auto.indice = u.indice; auto.distancia = u.distancia; auto.enRuta = u.distancia < MITAD_RUTA + 0.8;
}
export function ponerEn(auto, pista, i) {
  i = pista.mod(i); auto.colocar(pista.x[i], pista.z[i], pista.yaw[i], i); situar(auto, pista);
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
