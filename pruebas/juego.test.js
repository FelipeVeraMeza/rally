import test from 'node:test';
import assert from 'node:assert/strict';
import { crearPista, ponerEn, situar } from '../src/pista.js';
import { crearDecorado, crearObstaculos } from '../src/decorado.js';
import { crearSimulador } from '../src/simulador.js';
import { crearConductor, OPCIONES } from '../src/mandos.js';
import { crearCarrera, SALIDA, TRAMOS } from '../src/carrera.js';
import { pilotar } from '../src/piloto.js';
import { formatoTiempo } from '../src/util.js';

const pista = crearPista(), decorado = crearDecorado(pista), obstaculos = crearObstaculos([...decorado.arboles, ...decorado.rocas]), MITAD_RUTA = pista.mitad, MUNDO = pista.mundo;
const sup = (x, z, i) => ({ ...pista.superficie(x, z, i, {}) });

function correr(fps, ritmo = 1) {
  const auto = crearSimulador(pista), conductor = crearConductor(auto), carrera = crearCarrera(pista);
  ponerEn(auto, pista, SALIDA); carrera.iniciar();
  const d = { maxDist: 0, maxKmh: 0, golpes: 0, fuera: 0, saltados: 0, derrape: 0, inclina: 1, sus: 0 };
  for (let t = 0; t < 240 && carrera.estado !== 'meta'; t += 1 / fps) {
    conductor.conducir(pilotar(auto, pista, ritmo), OPCIONES, 1 / fps, obstaculos.cerca(auto.x, auto.z), carrera.estado === 'cuenta'); situar(auto, pista);
    if (carrera.avanzar(auto, 1 / fps) === 'saltado') d.saltados++;
    d.maxDist = Math.max(d.maxDist, auto.distancia); d.maxKmh = Math.max(d.maxKmh, auto.rapidez * 3.6); d.inclina = Math.min(d.inclina, auto.arribaY);
    if (auto.adelante > 8) d.derrape = Math.max(d.derrape, Math.abs(Math.atan2(auto.lateral, auto.adelante)) * 57.3);
    if (auto.golpe > 1) d.golpes++; if (!auto.enRuta) d.fuera += 1 / fps; d.sus = Math.max(d.sus, ...auto.ruedas.map((r) => r.sus));
  }
  return { auto, carrera, d };
}

test('C01 el circuito cabe en el mapa y no se cruza consigo mismo', () => {
  let min = Infinity;
  for (let i = 0; i < pista.n; i += 2) {
    assert.ok(Math.max(Math.abs(pista.x[i]), Math.abs(pista.z[i])) < MUNDO / 2 - 60);
    for (let j = i + 90; j < pista.n; j += 2) if (pista.n - (j - i) >= 90) min = Math.min(min, Math.hypot(pista.x[i] - pista.x[j], pista.z[i] - pista.z[j]));
  }
  assert.ok(min > 30, `tramos a ${min} m`);
});
test('C02 no hay obstaculos sobre el camino', () => { for (const o of obstaculos.lista) assert.ok(pista.ubicar(o.x, o.z).distancia > MITAD_RUTA + 2); });
test('C03 el piloto completa la vuelta con el simulador, sin chocar ni salirse', () => {
  const { carrera, d } = correr(60); console.log(`vuelta ${formatoTiempo(carrera.tiempo)}`, d);
  assert.equal(carrera.estado, 'meta'); assert.equal(carrera.parciales.length, TRAMOS); assert.equal(d.saltados, 0); assert.equal(d.golpes, 0); assert.equal(d.fuera, 0); assert.ok(d.inclina > 0.95);
});
test('C04 la vuelta casi no cambia entre 30 y 144 cuadros por segundo', () => { const a = correr(30).carrera.tiempo, b = correr(144).carrera.tiempo; console.log(`30: ${a.toFixed(2)} s, 144: ${b.toFixed(2)} s`); assert.ok(Math.abs(a - b) < 2); });
test('C05 la huella agarra mas que el borde, y el borde mas que el pasto', () => {
  const i = 600, en = (d) => sup(pista.x[i] - Math.cos(pista.yaw[i]) * d, pista.z[i] + Math.sin(pista.yaw[i]) * d, i), [h, b, p] = [en(1.2), en(3.3), en(8)];
  assert.ok(h.mu > b.mu && b.mu > p.mu); assert.ok(h.rodadura < b.rodadura && b.rodadura < p.rodadura);
});
test('C06 el camino es suave: sin escalones entre metros y con irregularidad de pocos centimetros', () => {
  let salto = 0, rel = 0; for (let i = 0; i < pista.n; i++) { const j = pista.mod(i + 1), k = pista.mod(i + 2), h = (q) => pista.altura(pista.x[q], pista.z[q]); salto = Math.max(salto, Math.abs(h(i) - 2 * h(j) + h(k))); rel = Math.max(rel, pista.baches.some((b) => Math.abs(b.i - i) < 4) ? 0 : Math.abs(sup(pista.x[i], pista.z[i], i).relieve)); }
  assert.ok(salto < 0.05, `salto ${salto}`); assert.ok(rel > 0.005 && rel < 0.04, `relieve ${rel}`);
});
test('C07 las lomas despegan el auto a alta velocidad', () => {
  const auto = crearSimulador(pista), c = crearConductor(auto); ponerEn(auto, pista, pista.lomas[1] - 25); auto.vx = Math.sin(auto.yaw) * 36; auto.vz = Math.cos(auto.yaw) * 36; for (const r of auto.ruedas) r.w = 36 / auto.ficha.radio;
  let aire = 0; for (let i = 0; i < 90; i++) { c.conducir({ gas: 1, freno: 0, giro: 0, mano: false }, OPCIONES, 1 / 60); situar(auto, pista); if (!auto.enSuelo) aire += 1 / 60; } console.log(`aire a 130 km/h: ${aire.toFixed(2)} s`); assert.ok(aire > 0.15);
});
test('C08 aguanta 60 s de manejo erratico sin errores numericos', () => {
  const auto = crearSimulador(pista), c = crearConductor(auto); ponerEn(auto, pista, 0); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; let e = { gas: 0, freno: 0, giro: 0, mano: false };
  for (let i = 0; i < 3600; i++) {
    if (i % 25 === 0) e = { gas: r() < 0.8 ? 1 : 0, freno: r() < 0.2 ? 1 : 0, giro: r() * 2 - 1, mano: r() < 0.2 }; c.conducir(e, { ayudas: r() < 0.5, automatico: true }, 1 / 60, obstaculos.cerca(auto.x, auto.z)); situar(auto, pista);
    assert.ok(Number.isFinite(auto.px + auto.py + auto.pz + auto.q[3] + auto.motor.rpm) && auto.rapidez < 90 && auto.py > pista.altura(auto.px, auto.pz) - 0.6, `cuadro ${i}`);
  }
});
test('C09 saltarse un control se detecta y se recupera al reaparecer', () => {
  const auto = crearSimulador(pista), k = crearCarrera(pista); k.iniciar(); k.avanzar(auto, 4); ponerEn(auto, pista, k.lineas[1] + 60); assert.equal(k.avanzar(auto, 0.1), 'saltado');
  ponerEn(auto, pista, k.reaparicion(auto.indice)); assert.equal(k.avanzar(auto, 0.1), null); ponerEn(auto, pista, k.lineas[1] + 1); assert.equal(k.avanzar(auto, 0.1), 'control');
});
test('C10 el record solo cambia si se mejora', () => {
  const guardado = { tiempo: 1, parciales: [] }, auto = crearSimulador(pista), c = crearCarrera(pista, guardado); c.iniciar(); c.avanzar(auto, 4);
  for (let k = 1; k <= TRAMOS; k++) { ponerEn(auto, pista, c.lineas[k % TRAMOS] + 1); c.avanzar(auto, 1); } assert.equal(c.estado, 'meta'); assert.equal(c.mejoro, false); assert.equal(c.record, guardado);
});
test('C11 formato de tiempo', () => { assert.equal(formatoTiempo(83.456), '1:23.46'); assert.equal(formatoTiempo(59.999), '1:00.00'); assert.equal(formatoTiempo(null), '--:--.--'); });
test('C12 un cuadro de duracion cero no rompe nada', () => { const a = crearSimulador(pista), c = crearConductor(a); ponerEn(a, pista, 150); c.conducir({ gas: 1, freno: 0, giro: 0, mano: false }, OPCIONES, 0); c.conducir({ gas: 1, freno: 0, giro: 0, mano: false }, OPCIONES, 1 / 60); assert.ok(Number.isFinite(a.px + a.py + a.vy)); });
test('C13 el auto reaparece apoyado y derecho en cualquier punto del circuito', () => {
  const a = crearSimulador(pista), c = crearConductor(a); for (let i = 0; i < pista.n; i += 90) { ponerEn(a, pista, i); for (let k = 0; k < 30; k++) c.conducir({ gas: 0, freno: 0, giro: 0, mano: false }, OPCIONES, 1 / 60, null, true); assert.ok(a.enSuelo && a.arribaY > 0.96 && a.rapidez < 0.4, `${i}: ${a.arribaY} ${a.rapidez}`); }
});
test('C14 las notas coinciden con el sentido de cada curva', () => {
  assert.ok(pista.notas.length > 10); for (const q of pista.notas.filter((n) => n.tipo === 'curva')) { let g = 0; for (let k = 0; k < q.largo; k++) g += pista.curvatura[pista.mod(q.indice + k)]; assert.equal(g > 0, q.derecha); assert.ok(q.grado >= 1 && q.grado <= 5); }
});
