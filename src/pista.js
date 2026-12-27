// Trazado, relieve, superficie y notas de copiloto. Sin graficos: se puede probar con Node.
import { CatmullRomCurve3, Vector3 } from '../lib/three.module.js';
import { FUERA, NOMBRES_SUP, SUPERFICIES } from './superficies.js';
import { generarPuntos, TRAMOS_BASE } from './tramos.js';
import { angulo, azar, limitar, mezclar, relieve, suave } from './util.js';

const PASO = 2.5; // metros entre puntos del terreno
// Con esta forma el auto despega desde unos 95 km/h, como en una loma real de rally.
const ALTO_LOMA = 1.35, LARGO_LOMA = 10;

function ubicarLomas(curvatura, mod, cuantas) {
  const n = curvatura.length, puntaje = [];
  for (let i = 0; i < n; i += 5) {
    let peor = 0;
    for (let k = -25; k <= 65; k += 3) peor = Math.max(peor, Math.abs(curvatura[mod(i + k)])); // el aterrizaje importa mas
    if (i > 60 && i < n - 60) puntaje.push([peor, i]);
  }
  const elegidas = [];
  for (const [, i] of puntaje.sort((a, b) => a[0] - b[0])) {
    if (elegidas.length < cuantas && elegidas.every((j) => Math.min(Math.abs(i - j), n - Math.abs(i - j)) > 220)) elegidas.push(i);
  }
  return elegidas.sort((a, b) => a - b);
}

export function crearPista(def = TRAMOS_BASE[0]) {
  const mundo = def.mundo, mitad = def.mitad, CELDAS = Math.round(mundo / PASO), medio = mundo / 2, semilla = def.semilla ?? 0;
  const puntos = def.puntos ?? generarPuntos(def);
  const natural = (x, z) => {
    const borde = suave(medio - 100, medio, Math.max(Math.abs(x), Math.abs(z)));
    return relieve(x / 130 + 40 + semilla, z / 130 + 40) * (def.relieve ?? 34) + borde * (25 + relieve(x / 60, z / 60 + semilla) * 75);
  };
  const curva = new CatmullRomCurve3(puntos.map(([x, z]) => new Vector3(x, 0, z)), true, 'centripetal');
  curva.arcLengthDivisions = Math.max(4000, puntos.length * 80);
  const n = Math.floor(curva.getLength()), pts = curva.getSpacedPoints(n);
  const x = new Float64Array(n), z = new Float64Array(n), y = new Float64Array(n), yaw = new Float64Array(n), curvatura = new Float64Array(n);
  const mod = (i) => ((i % n) + n) % n;
  for (let i = 0; i < n; i++) { x[i] = pts[i].x; z[i] = pts[i].z; }
  for (let i = 0; i < n; i++) { const a = mod(i - 1), b = mod(i + 1); yaw[i] = Math.atan2(x[b] - x[a], z[b] - z[a]); }
  // Curvatura media en 12 m. Positiva = derecha.
  for (let i = 0; i < n; i++) curvatura[i] = -angulo(yaw[mod(i + 6)] - yaw[mod(i - 6)]) / 12;
  // Peralte: el camino se inclina hacia adentro de la curva, hasta 6 %.
  const crudo = curvatura.map((c) => limitar(c * 1.6, -0.06, 0.06)), peralte = new Float64Array(n);
  for (let i = 0; i < n; i++) { let t = 0; for (let k = -12; k <= 12; k++) t += crudo[mod(i + k)]; peralte[i] = t / 25; }

  const base = Array.from({ length: n }, (_, i) => natural(x[i], z[i]));
  for (let i = 0; i < n; i++) { let t = 0; for (let k = -30; k <= 30; k++) t += base[mod(i + k)]; y[i] = t / 61; }
  const lomas = ubicarLomas(curvatura, mod, def.lomas ?? 3);
  for (const c of lomas) for (let k = -45; k <= 45; k++) y[mod(c + k)] += ALTO_LOMA * Math.exp(-(k * k) / (2 * LARGO_LOMA ** 2));
  // Curvatura vertical en 10 m. Positiva = cresta: ahi el auto pierde peso.
  const cresta = new Float64Array(n);
  for (let i = 0; i < n; i++) cresta[i] = -(y[mod(i + 5)] - 2 * y[i] + y[mod(i - 5)]) / 25;

  // Superficie de cada metro del camino
  const tipo = new Uint8Array(n), partes = def.superficie ?? [[0, 'ripio']];
  for (let i = 0; i < n; i++) { let s = partes[0][1]; for (const [f, q] of partes) if (i / n >= f) s = q; tipo[i] = NOMBRES_SUP.indexOf(s); }
  const S = NOMBRES_SUP.map((k) => SUPERFICIES[k]), fuera = FUERA[def.paisaje] ?? FUERA.pasto;

  // Baches (posicion lateral, radio, profundidad) y vados de agua, repartidos con la semilla del tramo.
  const r = azar(semilla * 31 + 77), baches = [], bacheEn = new Int16Array(n).fill(-1), agua = new Float32Array(n), vados = [];
  for (let k = 0; k < (def.baches ?? 0); k++) {
    const i = 80 + Math.floor(r() * (n - 160)), b = { i, lat: (r() - 0.5) * mitad * 1.3, radio: 0.45 + r() * 0.4, hondo: 0.06 + r() * 0.05 };
    if (lomas.some((l) => Math.abs(l - i) < 60) || baches.some((o) => Math.abs(o.i - i) < 8)) continue;
    b.x = x[i] + Math.cos(yaw[i]) * b.lat; b.z = z[i] - Math.sin(yaw[i]) * b.lat; baches.push(b);
    for (let q = -2; q <= 2; q++) bacheEn[mod(i + q)] = baches.length - 1;
  }
  for (let k = 0; k < (def.vados ?? 0); k++) {
    // En el punto mas bajo y recto de cada parte del recorrido
    const a = Math.floor((n * (k + 0.2)) / def.vados), b = Math.floor((n * (k + 0.9)) / def.vados); let mejor = a, nota = Infinity;
    for (let i = a; i < b; i += 3) { const v = y[i] + Math.abs(curvatura[i]) * 400 + (lomas.some((l) => Math.abs(l - i) < 90) ? 99 : 0); if (v < nota) { nota = v; mejor = i; } }
    vados.push(mejor); for (let q = -7; q <= 7; q++) agua[mod(mejor + q)] = 0.22 * suave(8, 4, Math.abs(q));
  }

  // Mapa de alturas: exacto en el camino y fundido con el cerro hacia afuera.
  const lado = CELDAS + 1, distancia = new Float32Array(lado * lado).fill(1e9), sobreRuta = new Float32Array(lado * lado), cercano = new Int32Array(lado * lado).fill(-1);
  const alcance = Math.ceil(42 / PASO);
  for (let i = 0; i < n; i++) {
    const ci = Math.round((x[i] + medio) / PASO), cj = Math.round((z[i] + medio) / PASO);
    for (let j = Math.max(0, cj - alcance); j <= Math.min(CELDAS, cj + alcance); j++) for (let k = Math.max(0, ci - alcance); k <= Math.min(CELDAS, ci + alcance); k++) {
      const dx = k * PASO - medio - x[i], dz = j * PASO - medio - z[i], d = Math.sqrt(dx * dx + dz * dz), id = j * lado + k;
      if (d < distancia[id]) { distancia[id] = d; cercano[id] = i; }
    }
  }
  const alturas = new Float32Array(lado * lado);
  for (let id = 0; id < lado * lado; id++) {
    const px = (id % lado) * PASO - medio, pz = Math.floor(id / lado) * PASO - medio, i = cercano[id], alto = natural(px, pz);
    if (i < 0) { alturas[id] = alto; continue; }
    // Altura en el punto exacto, no en la muestra mas cercana: evita escalones.
    const dx = px - x[i], dz = pz - z[i], sy = Math.sin(yaw[i]), cy = Math.cos(yaw[i]);
    const avance = limitar(dx * sy + dz * cy, -1, 1), izquierda = limitar(dx * cy - dz * sy, -mitad - 3, mitad + 3);
    sobreRuta[id] = y[i] + (avance * (y[mod(i + 1)] - y[mod(i - 1)])) / 2 + izquierda * peralte[i];
    alturas[id] = mezclar(sobreRuta[id], alto, suave(mitad + 4, 40, distancia[id]));
  }

  // Superficie suave (bicubica) sobre la misma grilla que se dibuja: el auto no siente los triangulos.
  const cub = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  function altura(px, pz) {
    const gx = limitar((px + medio) / PASO, 1, CELDAS - 1.001), gz = limitar((pz + medio) / PASO, 1, CELDAS - 1.001);
    const k = Math.floor(gx), j = Math.floor(gz), u = gx - k, v = gz - j, o = (j - 1) * lado + k - 1, A = alturas;
    const f0 = cub(A[o], A[o + 1], A[o + 2], A[o + 3], u), o1 = o + lado, o2 = o1 + lado, o3 = o2 + lado;
    return cub(f0, cub(A[o1], A[o1 + 1], A[o1 + 2], A[o1 + 3], u), cub(A[o2], A[o2 + 1], A[o2 + 2], A[o2 + 3], u), cub(A[o3], A[o3 + 1], A[o3 + 2], A[o3 + 3], u), v);
  }

  const pista = { def, n, mundo, mitad, x, y, z, yaw, curvatura, cresta, peralte, lomas, baches, vados, agua, tipo, alturas, lado, paso: PASO, altura, mod, lluvia: 0 };

  // Huellas que se profundizan con cada pasada.
  const surco = new Float32Array(n);
  pista.surco = surco;
  pista.restaurar = () => { for (let i = 0; i < n; i++) surco[i] = 0.012 * S[tipo[i]].surco; };
  pista.restaurar();
  pista.gastar = (i, cuanto) => { surco[i] = Math.min(0.09, surco[i] + cuanto * S[tipo[i]].surco); };

  // Agarre, resistencia e irregularidad en un punto. La huella esta barrida y compacta; el borde, suelto.
  pista.superficie = (px, pz, i, o) => {
    let dx = px - x[i], dz = pz - z[i];
    const k = mod(i + Math.round(limitar(dx * Math.sin(yaw[i]) + dz * Math.cos(yaw[i]), -6, 6)));
    dx = px - x[k]; dz = pz - z[k];
    const d = Math.abs(dx * Math.cos(yaw[k]) - dz * Math.sin(yaw[k])), lejos = dx * dx + dz * dz > 900, s = S[tipo[k]];
    const suelto = suave(1.3, mitad - 0.45, d), afuera = lejos ? 1 : suave(mitad - 0.1, mitad + 0.9, d);
    const mojado = 1 - pista.lluvia * (1 - s.lluvia);
    o.mu = mezclar(mezclar(s.mu[0], s.mu[1], suelto) * mojado, fuera.mu * (1 - 0.15 * pista.lluvia), afuera);
    o.rodadura = mezclar(mezclar(s.rod[0], s.rod[1], suelto), fuera.rod, afuera);
    o.forma = s.forma * (1 - afuera); o.tipo = tipo[k]; o.agua = 0;
    const aspero = mezclar(s.aspero * (1 + suelto * 0.5), 2.6, afuera);
    o.relieve = aspero * ((relieve(px / 3.6, pz / 3.6, 1) - 0.5) * 0.034 + (relieve(px / 1.15 + 50, pz / 1.15, 1) - 0.5) * 0.013);
    if (!lejos) {
      if (afuera < 1) {
        const h = (d - 0.85) / 0.32; if (h > -2.5 && h < 2.5) o.relieve -= surco[k] * Math.exp(-h * h);
        if (bacheEn[k] >= 0) { const b = baches[bacheEn[k]], q = Math.hypot(px - b.x, pz - b.z) / b.radio; if (q < 1) o.relieve -= b.hondo * (1 - q * q); }
        if (agua[k] > 0) { o.agua = agua[k]; o.mu *= 0.86; }
      }
      const c = d - mitad; if (c > 0.6 && c < 2.2) o.relieve -= 0.12 * Math.sin(((c - 0.6) / 1.6) * Math.PI); // cuneta
    }
    return o;
  };
  pista.agarre = (i) => { const s = S[tipo[i]]; return s.mu[0] * (1 - pista.lluvia * (1 - s.lluvia)); };

  // Punto del camino mas cercano. Busca cerca del anterior y, si se alejo, en todo el circuito.
  pista.ubicar = (px, pz, previo = -1) => {
    let mejor = -1, d2 = Infinity;
    const probar = (i) => { const q = (x[i] - px) ** 2 + (z[i] - pz) ** 2; if (q < d2) { d2 = q; mejor = i; } };
    if (previo >= 0) for (let k = -30; k <= 30; k++) probar(mod(previo + k));
    if (d2 > 25 * 25) for (let i = 0; i < n; i++) probar(i);
    return { indice: mejor, distancia: Math.sqrt(d2) };
  };
  // Distancia al camino en cualquier punto, desde la grilla: rapida para repartir decorado.
  pista.lejania = (px, pz) => { const k = Math.round((px + medio) / PASO), j = Math.round((pz + medio) / PASO); return k < 0 || j < 0 || k > CELDAS || j > CELDAS ? 0 : distancia[j * lado + k]; };
  pista.notas = crearNotas(pista);
  return pista;
}

// Actualiza en que parte del circuito esta el auto y desgasta las huellas por donde paso.
export function situar(auto, pista, dt = 0) {
  const u = pista.ubicar(auto.x, auto.z, auto.indice);
  auto.indice = u.indice; auto.distancia = u.distancia; auto.enRuta = u.distancia < pista.mitad + 0.8;
  if (dt > 0 && auto.enRuta) for (const r of auto.ruedas) if (r.toca && r.eje) pista.gastar(u.indice, (0.00012 + 0.0009 * Math.min(r.patina, 10)) * dt * 20);
}
export function ponerEn(auto, pista, i) {
  i = pista.mod(i); auto.colocar(pista.x[i], pista.z[i], pista.yaw[i], i); situar(auto, pista);
}

// Convierte las curvas en notas de rally: 1 = muy cerrada, 5 = casi recta. Tambien avisa las lomas.
function crearNotas({ n, curvatura, mod, lomas, vados }) {
  const notas = [], umbral = 1 / 110;
  let inicio = 0;
  while (inicio < n - 1 && Math.abs(curvatura[inicio]) > umbral) inicio++;
  for (let k = 0; k < n; k++) {
    const i = mod(inicio + k);
    if (Math.abs(curvatura[i]) <= umbral) continue;
    const signo = Math.sign(curvatura[i]);
    let largo = 0, maximo = 0, giro = 0;
    while (k + largo < n) {
      const c = curvatura[mod(i + largo)];
      if (Math.sign(c) !== signo || Math.abs(c) <= umbral) break;
      maximo = Math.max(maximo, Math.abs(c)); giro += Math.abs(c); largo++;
    }
    const radio = 1 / maximo, grado = radio < 25 ? 1 : radio < 38 ? 2 : radio < 52 ? 3 : radio < 75 ? 4 : 5;
    if (largo >= 8) {
      // Se cierra o se abre: compara la curvatura maxima de la primera y la segunda mitad.
      let a = 0, b = 0; for (let q = 0; q < largo; q++) { const c = Math.abs(curvatura[mod(i + q)]); if (q < largo / 2) a = Math.max(a, c); else b = Math.max(b, c); }
      notas.push({ indice: i, largo, grado, derecha: signo > 0, larga: giro > 1.75, cierra: b > a * 1.35 && largo > 25, abre: a > b * 1.35 && largo > 25 });
    }
    k += largo;
  }
  const extra = [...lomas.map((l) => ({ indice: mod(l - 6), largo: 12, tipo: 'loma' })), ...vados.map((v) => ({ indice: mod(v - 8), largo: 16, tipo: 'agua' }))];
  const todas = [...notas.map((q) => ({ tipo: 'curva', ...q })), ...extra].sort((a, b) => a.indice - b.indice);
  // Distancia hasta la nota siguiente, para encadenarlas.
  todas.forEach((q, i) => { const s = todas[(i + 1) % todas.length]; q.hasta = mod(s.indice - (q.indice + q.largo)); if (q.hasta > n / 2) q.hasta = 0; });
  return todas;
}
