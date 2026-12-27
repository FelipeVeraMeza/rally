// Camaras: persecucion lejos y cerca, capo, cabina, mirar atras, television para la repeticion y vuelta alrededor del auto.
import * as T from '../lib/three.module.js';
import { angulo, limitar, mezclar } from './util.js';

export const CAMARAS = ['lejos', 'cerca', 'capo', 'cabina'];

export function crearCamaras(camara, cuerpo, pista) {
  const mira = new T.Vector3(), aux = new T.Vector3(), q = new T.Vector3(); let rumbo = 0, orbita = 0, sacudida = 0, salto = true, tv = null, tvHasta = 0;
  const suelo = () => { camara.position.y = Math.max(camara.position.y, pista.altura(camara.position.x, camara.position.z) + 0.7); };
  const enfocar = (fov, dt, rapido = 4) => { camara.fov = salto ? fov : mezclar(camara.fov, fov, 1 - Math.exp(-rapido * dt)); camara.updateProjectionMatrix(); camara.lookAt(mira); salto = false; };
  return {
    saltar() { salto = true; tv = null; }, sacudir(f) { sacudida = Math.max(sacudida, f); }, girar(a) { orbita += a; },
    // o: { vista, atras, campo, sacudir, calmo }
    jugar(auto, dt, o) {
      camara.up.set(0, 1, 0); const fov = 60 + o.campo + (o.calmo ? 0 : limitar(auto.rapidez / 50, 0, 1) * 15);
      if (o.vista === 'cabina' || o.vista === 'capo') { // van atornilladas al auto: se siente el cabeceo real
        cuerpo.updateMatrixWorld(); const cab = o.vista === 'cabina'; camara.position.copy(cuerpo.localToWorld(q.set(cab ? 0.34 : 0, cab ? 0.83 : 0.74, cab ? -0.3 : 0.7))); cuerpo.localToWorld(mira.set(cab ? 0.2 : 0, cab ? -0.6 : -0.5, o.atras ? -20 : 20)); camara.up.set(0, 1, 0).applyQuaternion(cuerpo.quaternion);
        if (o.atras) camara.position.copy(cuerpo.localToWorld(q.set(0, 0.95, -2.3)));
      } else {
        // Sigue un poco el derrape: mira entre el morro y la direccion real.
        const dir = auto.adelante > 5 ? auto.yaw + angulo(Math.atan2(auto.vx, auto.vz) - auto.yaw) * 0.45 : auto.yaw; rumbo = salto ? dir : rumbo + angulo(dir - rumbo) * (1 - Math.exp(-6.5 * dt));
        const cerca = o.vista === 'cerca', lejos = (cerca ? 4.3 : 5.7) + auto.rapidez * (o.calmo ? 0 : 0.022), alto = cerca ? 1.75 : 2.35, a = rumbo + (o.atras ? Math.PI : 0);
        camara.position.set(auto.x - Math.sin(a) * lejos, mezclar(salto || o.atras ? auto.y + alto : camara.position.y, auto.y + alto, 1 - Math.exp(-9 * dt)), auto.z - Math.cos(a) * lejos); mira.set(auto.x + Math.sin(a) * 5, auto.y + 1.1, auto.z + Math.cos(a) * 5); suelo();
      }
      sacudida *= Math.exp(-7 * dt); if (o.sacudir && sacudida > 0.01) camara.position.add(aux.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(sacudida));
      enfocar(o.vista === 'cabina' ? fov + 6 : fov, dt);
    },
    // Gira lento alrededor del auto. corre: metros hacia el lado, para dejar espacio al panel.
    rodear(auto, dt, corre = 0, quieta = false) {
      camara.up.set(0, 1, 0); if (!quieta) orbita += dt * 0.14; const a = quieta ? orbita : auto.yaw + 2.5 + Math.sin(orbita) * 0.7;
      q.set(auto.x + Math.sin(a) * 7.6, auto.y + 2.4, auto.z + Math.cos(a) * 7.6); mira.set(auto.x - Math.cos(a) * corre, auto.y + 0.8, auto.z + Math.sin(a) * corre); camara.position.lerp(q, salto || quieta ? 1 : 1 - Math.exp(-7 * dt)); suelo(); enfocar(48, dt);
    },
    // Camaras fijas al borde del camino, como en television
    television(auto, dt, t) {
      camara.up.set(0, 1, 0);
      if (!tv || t > tvHasta || t < tvHasta - 9 || camara.position.distanceTo(aux.set(auto.x, auto.y, auto.z)) > 95) { const i = pista.mod(auto.indice + 38 + Math.round(auto.rapidez * 0.8)), lado = Math.sin(i * 7.3) > 0 ? 1 : -1, d = lado * (pista.mitad + 3.2 + Math.abs(Math.sin(i)) * 3); tv = [pista.x[i] + Math.cos(pista.yaw[i]) * d, 0, pista.z[i] - Math.sin(pista.yaw[i]) * d]; tv[1] = pista.altura(tv[0], tv[2]) + 1.3 + Math.abs(Math.cos(i * 3)) * 2.4; tvHasta = t + 7; salto = true; }
      camara.position.set(...tv); mira.set(auto.x, auto.y + 0.7, auto.z); enfocar(limitar(2100 / (12 + camara.position.distanceTo(mira) * 1.9), 14, 58), dt, 6);
    },
  };
}
