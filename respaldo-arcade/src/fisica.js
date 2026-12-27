// Manejo del auto: arcade, con derrape en tierra. Unidades en metros y segundos.
import { MITAD_RUTA, MUNDO } from './pista.js';
import { angulo, limitar, suave } from './util.js';

export const AJUSTES = {
  aceleracion: 13, freno: 24, reversa: 7, velMax: 50, velReversa: 9,
  agarreTierra: 17, agarrePasto: 11, agarreMano: 6.5, gravedad: 19, giro: 1.75,
};
const RADIO_AUTO = 1.15;

export function crearAuto(pista) {
  const a = {
    x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, giro: 0, volante: 0,
    adelante: 0, lateral: 0, rapidez: 0, enSuelo: true, enRuta: true,
    indice: 0, distancia: 0, golpe: 0, caida: 0,
  };
  a.colocar = (i) => {
    i = pista.mod(i);
    Object.assign(a, {
      x: pista.x[i], z: pista.z[i], yaw: pista.yaw[i], vx: 0, vy: 0, vz: 0, giro: 0, volante: 0,
      adelante: 0, lateral: 0, rapidez: 0, enSuelo: true, enRuta: true, indice: i, distancia: 0, golpe: 0, caida: 0,
    });
    a.y = pista.altura(a.x, a.z);
  };
  return a;
}

// control: { gas, freno, giro (-1 izquierda, 1 derecha), mano }
export function avanzar(a, control, pista, obstaculos, dtTotal) {
  a.golpe = 0; a.caida = 0;
  if (!(dtTotal > 0)) return; // el primer cuadro puede durar 0
  const pasos = Math.max(1, Math.ceil(dtTotal * 120 - 1e-6));
  for (let i = 0; i < pasos; i++) paso(a, control, pista, obstaculos, dtTotal / pasos);
}

function paso(a, c, pista, obstaculos, dt) {
  const J = AJUSTES;
  const sx = Math.sin(a.yaw), cz = Math.cos(a.yaw);
  let vf = a.vx * sx + a.vz * cz;       // hacia adelante
  let vl = -a.vx * cz + a.vz * sx;      // hacia la derecha
  const rapidoVolante = Math.abs(c.giro) > 0.01 ? 5 : 9;
  a.volante += limitar(c.giro - a.volante, -rapidoVolante * dt, rapidoVolante * dt);

  if (a.enSuelo) {
    if (c.gas > 0) {
      const tope = a.enRuta ? J.velMax : J.velMax * 0.62;
      vf += c.gas * J.aceleracion * Math.max(-0.4, 1 - (vf / tope) ** 2) * dt;
    }
    if (c.freno > 0) {
      if (vf > 0.6) vf = Math.max(0, vf - c.freno * J.freno * dt);
      else vf -= c.freno * J.reversa * Math.max(0, 1 + vf / J.velReversa) * dt;
    }
    if (c.mano) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 7 * dt);
    vf -= vf * (a.enRuta ? 0.05 : 0.22) * dt;
    if (!c.gas && !c.freno) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 1.6 * dt);

    // El agarre lateral tiene tope: al pasarlo, el auto derrapa.
    const agarre = c.mano ? J.agarreMano : a.enRuta ? J.agarreTierra : J.agarrePasto;
    vl -= limitar(vl * 9 * dt, -agarre * dt, agarre * dt);

    const v = Math.abs(vf);
    const efecto = suave(0, 7, v) * (1 - 0.42 * suave(18, J.velMax, v));
    let deseado = -a.volante * J.giro * efecto * Math.sign(vf || 1) * (c.mano ? 1.45 : 1);
    // El auto tiende a apuntar hacia donde se mueve; evita trompos eternos.
    if (vf > 4) deseado -= Math.atan2(vl, vf) * (c.mano ? 0.6 : 1.9);
    a.giro += (deseado - a.giro) * Math.min(1, 9 * dt);
  } else {
    a.giro *= 1 - 0.6 * dt;
  }
  a.vx = sx * vf - cz * vl;
  a.vz = cz * vf + sx * vl;
  a.yaw = angulo(a.yaw + a.giro * dt);

  if (a.enSuelo) {
    const e = 1.2;
    a.vx -= ((pista.altura(a.x + e, a.z) - pista.altura(a.x - e, a.z)) / (2 * e)) * 9.8 * dt;
    a.vz -= ((pista.altura(a.x, a.z + e) - pista.altura(a.x, a.z - e)) / (2 * e)) * 9.8 * dt;
  }
  const antes = pista.altura(a.x, a.z);
  a.x += a.vx * dt; a.z += a.vz * dt;

  for (const o of obstaculos.cerca(a.x, a.z)) {
    const dx = a.x - o.x, dz = a.z - o.z, min = o.r + RADIO_AUTO, d = Math.hypot(dx, dz);
    if (d >= min) continue;
    const nx = d > 1e-6 ? dx / d : 1, nz = d > 1e-6 ? dz / d : 0;
    a.x = o.x + nx * min; a.z = o.z + nz * min;
    const vn = a.vx * nx + a.vz * nz;
    if (vn < 0) {
      a.vx -= 1.35 * vn * nx; a.vz -= 1.35 * vn * nz;
      a.golpe = Math.max(a.golpe, -vn);
    }
  }
  const borde = MUNDO / 2 - 30;
  if (Math.abs(a.x) > borde) { a.x = limitar(a.x, -borde, borde); a.vx = 0; }
  if (Math.abs(a.z) > borde) { a.z = limitar(a.z, -borde, borde); a.vz = 0; }

  const suelo = pista.altura(a.x, a.z);
  a.vy -= J.gravedad * dt;
  a.y += a.vy * dt;
  if (a.y <= suelo) {
    const subida = (suelo - antes) / dt;
    if (!a.enSuelo) a.caida = Math.max(a.caida, subida - a.vy);
    a.y = suelo; a.vy = limitar(subida, -30, 14);
  }
  a.enSuelo = a.y - suelo < 0.14;

  const u = pista.ubicar(a.x, a.z, a.indice);
  a.indice = u.indice; a.distancia = u.distancia;
  a.enRuta = u.distancia < MITAD_RUTA + 1;
  a.adelante = a.vx * Math.sin(a.yaw) + a.vz * Math.cos(a.yaw);
  a.lateral = -a.vx * Math.cos(a.yaw) + a.vz * Math.sin(a.yaw);
  a.rapidez = Math.hypot(a.vx, a.vz);
}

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
