// Cielo, sol, estrellas, nubes, lluvia y nieve.
import * as T from '../lib/three.module.js';

export function crearCielo(simple = false) {
  const u = { sol: { value: new T.Vector3(0, 1, 0) }, alto: { value: new T.Color() }, medio: { value: new T.Color() }, bajo: { value: new T.Color() }, luz: { value: new T.Color() }, noche: { value: 0 }, gris: { value: 0 }, reloj: { value: 0 } };
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 d; uniform vec3 sol, alto, medio, bajo, luz; uniform float noche, gris, reloj;
      float azar(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 v = normalize(d); float h = clamp(v.y, 0.0, 1.0);
        vec3 c = mix(bajo, medio, smoothstep(0.0, 0.22, h)); c = mix(c, alto, smoothstep(0.15, 0.8, h));
        float s = max(dot(v, sol), 0.0); c += luz * (pow(s, 10.0) * 0.18 + pow(s, 1200.0) * 6.0) * (1.0 - gris) * (1.0 - noche * 0.7);
        ${simple ? '' : `if (v.y > 0.02) { vec2 p = v.xz / (v.y + 0.18) * 1.6 + reloj * 0.004; mat2 G = mat2(0.8, 0.6, -0.6, 0.8); vec2 a = G * p * 2.1 + 3.1, b = G * a * 2.0, e2 = G * b * 2.1; float n = ruido(p) * 0.46 + ruido(a) * 0.28 + ruido(b) * 0.16 + ruido(e2) * 0.1;
          float k = smoothstep(0.52 - gris * 0.4, 0.82 - gris * 0.3, n) * smoothstep(0.02, 0.2, v.y); c = mix(c, mix(vec3(0.96, 0.94, 0.9), medio, 0.35 + gris * 0.4) * (1.0 - noche * 0.92), k * 0.75); 
          if (noche > 0.5) { vec2 e = floor(v.xz / (v.y + 0.35) * 150.0); float b = azar(e); c += vec3(0.8, 0.86, 1.0) * step(0.9972, b) * (1.0 - k) * (1.0 - gris) * fract(b * 921.0); } }`}
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new T.Mesh(new T.SphereGeometry(900, 32, 20), mat); m.frustumCulled = false; m.renderOrder = -1;
  return { malla: m, u, ambiente(a) { u.sol.value.set(...a.sol).normalize(); for (const k of ['alto', 'medio', 'bajo', 'luz']) u[k].value.set(a[k]); u.noche.value = a.noche ? 1 : 0; u.gris.value = a.gotas || a.vista < 200 ? 1 : a.hora === 'nublado' ? 0.8 : 0; } };
}

// Gotas o copos dentro de una caja que sigue a la camara.
export function crearLluvia(total) {
  const base = new Float32Array(total * 6), punta = new Float32Array(total * 2), C = 26;
  for (let i = 0; i < total; i++) { const p = [Math.random() * C, Math.random() * C, Math.random() * C]; base.set([...p, ...p], i * 6); punta[i * 2 + 1] = 1; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(base, 3)); g.setAttribute('punta', new T.BufferAttribute(punta, 1));
  const u = { reloj: { value: 0 }, cam: { value: new T.Vector3() }, vel: { value: new T.Vector3() }, nieve: { value: 0 }, brillo: { value: 0.35 } };
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute float punta; uniform float reloj, nieve; uniform vec3 cam, vel; varying float a;
      void main(){ vec3 cae = vec3(1.2, mix(-19.0, -2.6, nieve), 0.6); vec3 p = position + cae * reloj; if (nieve > 0.5) p.xz += sin(reloj * 1.3 + position.zx * 3.0) * 0.4;
        p = mod(p - cam, ${C}.0) - ${C / 2}.0 + cam; p += (cae - vel) * punta * mix(0.028, 0.02, nieve); vec4 q = viewMatrix * vec4(p, 1.0); a = smoothstep(${C / 2}.0, 4.0, -q.z) * smoothstep(0.3, 1.2, -q.z); gl_Position = projectionMatrix * q; }`,
    fragmentShader: 'uniform float brillo, nieve; varying float a; void main(){ gl_FragColor = vec4(vec3(0.78, 0.83, 0.88), a * brillo * mix(1.0, 2.2, nieve)); }' });
  const m = new T.LineSegments(g, mat); m.frustumCulled = false; m.renderOrder = 5; m.visible = false;
  return { malla: m, avanzar(dt, camara, auto) { if (!m.visible) return; u.reloj.value += dt; u.cam.value.copy(camara.position); u.vel.value.set(auto.vx, auto.vy, auto.vz); }, ambiente(a) { m.visible = a.gotas > 0; u.nieve.value = a.nieva ? 1 : 0; u.brillo.value = a.noche ? 0.22 : 0.38; } };
}
