// Polvo, humo, agua y huellas que dejan las ruedas.
import * as T from '../lib/three.module.js';
import { NOMBRES_SUP, SUPERFICIES } from './superficies.js';
import { limitar } from './util.js';

export function crearParticulas(escena, total = 620) {
  const pos = new Float32Array(total * 3), dato = new Float32Array(total * 2), color = new Float32Array(total * 3), vel = new Float32Array(total * 3), vida = new Float32Array(total), dura = new Float32Array(total).fill(1), forma = new Float32Array(total * 2);
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('dato', new T.BufferAttribute(dato, 2)); geo.setAttribute('tinte', new T.BufferAttribute(color, 3));
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { alto: { value: 720 }, luz: { value: 1 } },
    vertexShader: `attribute vec2 dato; attribute vec3 tinte; varying float a; varying vec3 c; uniform float alto;
      void main(){ a = dato.y; c = tinte; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = min(dato.x * alto / max(-p.z, 0.1), 420.0); a *= smoothstep(0.8, 3.5, -p.z); }`,
    fragmentShader: `varying float a; varying vec3 c; uniform float luz; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float s = a * (1.0 - smoothstep(0.1, 1.0, d)); if (s < 0.004) discard; gl_FragColor = vec4(c * luz, s);
      #include <colorspace_fragment>
    }` });
  const puntos = new T.Points(geo, mat); puntos.frustumCulled = false; puntos.renderOrder = 4; escena.add(puntos); let sig = 0;
  const nueva = (x, y, z, vx, vy, vz, a, dur, t0, crece, c) => { const i = sig; sig = (sig + 1) % total; pos.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); color.set(c, i * 3); vida[i] = dura[i] = dur; dato[i * 2 + 1] = a; forma.set([t0, crece], i * 2); }, r = () => Math.random() - 0.5;
  return {
    mat, puntos,
    polvo(x, y, z, vx, vz, f, c) { nueva(x + r() * 0.4, y + 0.15, z + r() * 0.4, vx * 0.18 + r() * 2, (0.7 + Math.random() * 1.5) * (0.5 + f), vz * 0.18 + r() * 2, f, 0.7 + Math.random() * 0.9, 0.7, 3.4, c); },
    humo(x, y, z, f, c = [0.75, 0.76, 0.78]) { nueva(x + r() * 0.2, y, z + r() * 0.2, r() * 0.6, 1 + Math.random(), r() * 0.6, f, 1 + Math.random() * 0.8, 0.35, 1.9, c); },
    agua(x, y, z, vx, vz, f) { nueva(x + r() * 0.5, y + 0.1, z + r() * 0.5, vx * 0.5 + r() * 5, 2.5 + Math.random() * 3.5, vz * 0.5 + r() * 5, 0.55 * f, 0.45 + Math.random() * 0.35, 0.3, 1.1, [0.72, 0.78, 0.8]); },
    avanzar(dt) {
      for (let i = 0; i < total; i++) {
        if (vida[i] <= 0) { dato[i * 2 + 1] = 0; continue; }
        const antes = vida[i] / dura[i]; vida[i] = Math.max(0, vida[i] - dt); const t = vida[i] / dura[i];
        for (let k = 0; k < 3; k++) { pos[i * 3 + k] += vel[i * 3 + k] * dt; vel[i * 3 + k] *= 1 - 1.1 * dt; } if (forma[i * 2 + 1] < 1.2) vel[i * 3 + 1] -= 9 * dt;
        dato[i * 2] = forma[i * 2] + (1 - t) * forma[i * 2 + 1]; dato[i * 2 + 1] *= antes > 0 ? t / antes : 0;
      }
      geo.attributes.position.needsUpdate = geo.attributes.dato.needsUpdate = geo.attributes.tinte.needsUpdate = true;
    },
    limpiar() { vida.fill(0); dato.fill(0); }, vivas: () => vida.reduce((a, v) => a + (v > 0), 0),
  };
}

// Huellas: una cinta por rueda que se dibuja donde la rueda resbala. Al llenarse, reemplaza las mas antiguas.
export function crearHuellas(escena, pista, total = 1400) {
  const pos = new Float32Array(total * 12), col = new Float32Array(total * 16), ind = new Uint32Array(total * 6); for (let i = 0; i < total; i++) ind.set([0, 1, 2, 2, 1, 3].map((v) => i * 4 + v), i * 6);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 4)); g.setIndex(new T.BufferAttribute(ind, 1));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8 })); m.frustumCulled = false; m.renderOrder = 2; escena.add(m);
  const previa = [null, null, null, null]; let sig = 0;
  const TONO = { asfalto: [0.02, 0.02, 0.02], nieve: [0.42, 0.5, 0.6], hielo: [0.7, 0.8, 0.88], barro: [0.07, 0.045, 0.03], ripio: [0.17, 0.1, 0.055], arena: [0.3, 0.18, 0.09] };
  return {
    malla: m,
    marcar(auto) {
      let cambia = false;
      for (const r of auto.ruedas) {
        const suelta = r.toca && auto.rapidez + r.patina > 2 ? limitar((r.patina - 1.2) / 6, 0, 1) : 0, a = suelta * (NOMBRES_SUP[r.tipo] === 'asfalto' ? 0.75 : 0.42), p = previa[r.i];
        if (a < 0.03) { previa[r.i] = null; continue; }
        if (p && Math.hypot(r.px - p.x, r.pz - p.z) < 0.22) continue;
        const y = pista.altura(r.px, r.pz) + 0.045; let lados = null;
        if (p) {
          const dx = r.px - p.x, dz = r.pz - p.z, d = Math.hypot(dx, dz); if (d > 3) { previa[r.i] = null; continue; } const nx = (-dz / d) * 0.1, nz = (dx / d) * 0.1, c = TONO[NOMBRES_SUP[r.tipo]] ?? TONO.ripio; lados = [r.px + nx, y, r.pz + nz, r.px - nx, y, r.pz - nz];
          const ini = p.lados ?? [p.x + nx, p.y, p.z + nz, p.x - nx, p.y, p.z - nz], i = sig; sig = (sig + 1) % total; pos.set([...ini, ...lados], i * 12); col.set([...c, p.a, ...c, p.a, ...c, a, ...c, a], i * 16); cambia = true;
        }
        previa[r.i] = { x: r.px, y, z: r.pz, a, lados };
      }
      if (cambia) g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true;
    },
    cortar() { previa.fill(null); }, limpiar() { previa.fill(null); col.fill(0); g.attributes.color.needsUpdate = true; },
    cuantas: () => { let n = 0; for (let i = 3; i < col.length; i += 16) n += col[i] > 0; return n; },
  };
}

// Lo que levanta cada rueda segun la superficie, el agua y cuanto resbala.
export function crearEstela(particulas, huellas) {
  const falta = [0, 0, 0, 0]; let humo = 0;
  return (auto, dt, lluvia) => {
    huellas.marcar(auto);
    for (const r of auto.ruedas) {
      if (!r.toca || auto.rapidez + r.patina < 4) continue;
      const nombre = NOMBRES_SUP[r.tipo], s = SUPERFICIES[nombre], roce = limitar(r.patina / 9, 0, 1), firme = nombre === 'asfalto' && auto.enRuta;
      if (r.agua > 0.05 && auto.rapidez > 3) for (let k = 0; k < 2; k++) particulas.agua(r.px, r.py, r.pz, auto.vx, auto.vz, limitar(auto.rapidez / 14, 0.3, 1));
      if (firme) { falta[r.i] += dt * (lluvia ? (r.eje ? auto.rapidez * 0.9 : 0) : roce > 0.35 ? 45 * roce : 0); while (falta[r.i] > 1) { falta[r.i]--; if (lluvia) particulas.polvo(r.px, r.py, r.pz, auto.vx, auto.vz, 0.16, [0.7, 0.74, 0.78]); else particulas.humo(r.px, r.py + 0.1, r.pz, 0.22 * roce, [0.8, 0.8, 0.82]); } continue; }
      const f = (limitar(auto.rapidez / 60, 0, 0.45) + roce * 0.5) * (auto.enRuta ? 1 : 0.4) * (1 - 0.65 * lluvia);
      falta[r.i] += dt * (r.eje ? 14 + auto.rapidez * 0.4 + roce * 55 : 5 + roce * 45); while (falta[r.i] > 1) { falta[r.i]--; particulas.polvo(r.px, r.py, r.pz, auto.vx, auto.vz, f, s.polvo); }
    }
    const calor = limitar((auto.tempMotor - 112) / 20, 0, 1); humo += dt * calor * 26; while (humo > 1) { humo--; particulas.humo(auto.px + Math.sin(auto.yaw) * 1.5, auto.py + 0.4, auto.pz + Math.cos(auto.yaw) * 1.5, 0.3 + calor * 0.3, [0.85, 0.86, 0.88]); }
  };
}
