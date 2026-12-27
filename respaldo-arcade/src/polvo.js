// Nube de tierra que levantan las ruedas.
import * as T from '../../lib/three.module.js';

export function crearPolvo(escena, total = 420) {
  const pos = new Float32Array(total * 3), dato = new Float32Array(total * 2), vel = new Float32Array(total * 3), vida = new Float32Array(total), dura = new Float32Array(total).fill(1);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('dato', new T.BufferAttribute(dato, 2));
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { alto: { value: 720 } },
    vertexShader: `attribute vec2 dato; varying float a; uniform float alto;
      void main(){ a = dato.y; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p;
        gl_PointSize = min(dato.x * alto / max(-p.z, 0.1), 420.0); a *= smoothstep(1.0, 4.0, -p.z); }`,
    fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0;
      float s = a * (1.0 - smoothstep(0.1, 1.0, d)); if (s < 0.004) discard; gl_FragColor = vec4(0.52, 0.38, 0.23, s);
      #include <colorspace_fragment>
    }`,
  });
  const puntos = new T.Points(geo, mat); puntos.frustumCulled = false; escena.add(puntos);
  let sig = 0;
  return {
    mat,
    emitir(x, y, z, vx, vz, fuerza) {
      const i = sig; sig = (sig + 1) % total;
      pos.set([x + (Math.random() - 0.5) * 0.4, y + 0.15, z + (Math.random() - 0.5) * 0.4], i * 3);
      vel.set([vx * 0.18 + (Math.random() - 0.5) * 2, 0.7 + Math.random() * 1.5, vz * 0.18 + (Math.random() - 0.5) * 2], i * 3);
      vida[i] = dura[i] = 0.7 + Math.random() * 0.9; dato[i * 2 + 1] = fuerza;
      vel[i * 3 + 1] *= 0.5 + fuerza;
    },
    avanzar(dt) {
      for (let i = 0; i < total; i++) {
        if (vida[i] <= 0) { dato[i * 2 + 1] = 0; continue; }
        const antes = vida[i] / dura[i]; vida[i] = Math.max(0, vida[i] - dt); const t = vida[i] / dura[i];
        for (let k = 0; k < 3; k++) { pos[i * 3 + k] += vel[i * 3 + k] * dt; vel[i * 3 + k] *= 1 - 1.1 * dt; }
        dato[i * 2] = 0.7 + (1 - t) * 3.4; dato[i * 2 + 1] *= antes > 0 ? t / antes : 0;
      }
      geo.attributes.position.needsUpdate = geo.attributes.dato.needsUpdate = true;
    },
    limpiar() { vida.fill(0); },
  };
}
