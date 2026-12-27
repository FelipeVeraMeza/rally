// Arma la escena de un tramo y le aplica la hora y el clima.
import * as T from '../lib/three.module.js';
import { crearBosque } from './bosque.js';
import { crearCamino } from './camino.js';
import { crearCielo, crearLluvia } from './cielo.js';
import { crearTerreno } from './terreno.js';

export const CALIDAD = {
  baja: { sombra: 1024, alcance: 40, gotas: 500, pixeles: 1, densidad: 0.55, foco: true },
  media: { sombra: 2048, alcance: 55, gotas: 1100, pixeles: 1.5, densidad: 1, foco: true },
  alta: { sombra: 4096, alcance: 75, gotas: 2200, pixeles: 2, densidad: 1.25, foco: true },
};

export function crearMundo(pista, decorado, renderer, calidad = 'media') {
  const Q = CALIDAD[calidad], escena = new T.Scene(), cielo = crearCielo(), lluvia = crearLluvia(Q.gotas), camino = crearCamino(pista, calidad), bosque = crearBosque(pista, decorado, calidad), terreno = crearTerreno(pista);
  escena.fog = new T.Fog('#d9d3c0', 60, 520); escena.add(cielo.malla, lluvia.malla, terreno, camino.grupo, bosque.grupo);
  const relleno = new T.HemisphereLight('#bcd3ea', '#7d6a48', 1.3), sol = new T.DirectionalLight('#ffe2b4', 3); sol.castShadow = true;
  sol.shadow.mapSize.set(Q.sombra, Q.sombra); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.06; Object.assign(sol.shadow.camera, { left: -Q.alcance, right: Q.alcance, top: Q.alcance, bottom: -Q.alcance, near: 10, far: 320 });
  // Faros: un solo foco ancho, con el corte de luz hacia el suelo
  const foco = new T.SpotLight('#fff1d0', 0, 190, 0.7, 0.75, 1.3); foco.visible = false; escena.add(relleno, sol, sol.target, foco, foco.target);
  const generador = new T.PMREMGenerator(renderer), aux = new T.Scene(), cielo2 = crearCielo(true), suelo = new T.Mesh(new T.CircleGeometry(800, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#7d6a48' })); suelo.position.y = -20; aux.add(cielo2.malla, suelo);
  let reflejo = null, dir = new T.Vector3(), p1 = new T.Vector3();
  const m = {
    escena, bosque, cielo, foco,
    ambiente(a) {
      m.actual = a; cielo.ambiente(a); cielo2.ambiente(a); cielo2.u.luz.value.multiplyScalar(0.5); lluvia.ambiente(a); camino.mojar(a.lluvia); suelo.material.color.set(a.suelo);
      escena.fog.color.set(a.niebla); escena.fog.near = a.vista * 0.12; escena.fog.far = a.vista * 1.15; renderer.setClearColor(a.niebla); renderer.toneMappingExposure = a.noche ? 1.15 : 1;
      relleno.color.set(a.cielo); relleno.groundColor.set(a.suelo); relleno.intensity = a.ambiental; sol.color.set(a.luz); sol.intensity = a.fuerza; dir.set(...a.sol).normalize(); foco.visible = a.faros && Q.foco; foco.intensity = a.noche ? 1700 : 300;
      reflejo?.dispose(); reflejo = generador.fromScene(aux, 0.03, 1, 1000); escena.environment = reflejo.texture; escena.environmentIntensity = a.noche ? 0.25 : 0.55;
    },
    // Sombras y cielo siguen al auto; los faros van atornillados a el.
    seguir(p, camara, cuerpo, dt, auto) {
      cielo.malla.position.copy(camara.position); cielo.u.reloj.value += dt; lluvia.avanzar(dt, camara, auto); bosque.animar(dt, auto);
      const x = Math.round(p.x / 4) * 4, y = Math.round(p.y / 4) * 4, z = Math.round(p.z / 4) * 4; // a saltos, para que las sombras no tiemblen
      sol.target.position.set(x, y, z); sol.position.set(x + dir.x * 150, y + Math.max(dir.y * 150, 45), z + dir.z * 150);
      if (foco.visible) { foco.position.copy(cuerpo.localToWorld(p1.set(0, 0.35, 1.9))); foco.target.position.copy(cuerpo.localToWorld(p1.set(0, -1.7, 26))); foco.target.updateMatrixWorld(); }
    },
    // Libera la memoria de video al cambiar de tramo.
    liberar() {
      const vistos = new Set(), soltar = (o) => { if (o && !vistos.has(o)) { vistos.add(o); o.dispose?.(); } };
      escena.traverse((o) => { soltar(o.geometry); if (o.isInstancedMesh) o.dispose(); for (const x of [o.material].flat()) if (x) { for (const v of Object.values(x)) if (v?.isTexture && !v.userData.fija) soltar(v); soltar(x); } });
      sol.shadow.map?.dispose(); reflejo?.dispose(); generador.dispose(); cielo2.malla.geometry.dispose(); cielo2.malla.material.dispose(); suelo.geometry.dispose(); suelo.material.dispose(); escena.environment = null; escena.clear();
    },
  };
  bosque.iniciar(); return m;
}
