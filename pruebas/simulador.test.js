// Compara el simulador con resultados que se pueden calcular a mano o que son conocidos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FICHA } from '../src/ficha.js';
import { crearSimulador } from '../src/simulador.js';
import { crearConductor } from '../src/mandos.js';

const G = 9.81, RPM = 60 / (2 * Math.PI), CON = { ayudas: true, automatico: true }, SIN = { ayudas: false, automatico: true }, MANUAL = { ayudas: false, automatico: false };
const plano = (mu = 0.75, altura = () => 0) => ({ altura, superficie: (x, z, i, o) => { o.mu = mu; o.rodadura = 0.025; o.relieve = 0; } });
const ent = (o = {}) => ({ gas: 0, freno: 0, giro: 0, mano: false, ...o });
function nuevo(suelo = plano(), ficha = FICHA, paso) {
  const a = crearSimulador(suelo, ficha, paso), c = crearConductor(a);
  const ir = (seg, e = {}, op = CON, cada = null, obs = null) => { for (let i = 0; i < Math.round(seg * 60); i++) { c.conducir(ent(typeof e === 'function' ? e(a) : e), op, 1 / 60, obs); cada?.(a, i / 60); } };
  return { a, c, ir };
}
const lanzado = (v, o = {}) => { const s = nuevo(o.suelo, o.ficha, o.paso); while (s.a.adelante < v) s.ir(1 / 60, { gas: 1 }, o.op ?? CON); return s; };
const cerca = (x, y, tol, m = '') => assert.ok(Math.abs(x - y) <= tol, `${m} ${x} deberia ser ${y} ± ${tol}`);
const carga = (a, ...i) => i.reduce((t, k) => t + a.ruedas[k].carga, 0);
const media = (seg, s, e, f, op) => { let t = 0, n = 0; s.ir(seg, e, op, (a) => { t += f(a); n++; }); return t / n; };

test('S01 en reposo las cuatro ruedas suman el peso del auto', () => {
  const { a, ir } = nuevo(); ir(3);
  cerca(carga(a, 0, 1, 2, 3), FICHA.masa * G, 15); cerca(carga(a, 0, 1) / carga(a, 0, 1, 2, 3), FICHA.pesoDelante, 0.003);
  assert.ok(a.rapidez < 0.001); cerca(a.y, 0, 0.002);
});
test('S02 al frenar, el peso pasa adelante segun masa x desaceleracion x altura / entre ejes', () => {
  const s = lanzado(26); s.ir(0.8, { freno: 1 });
  let del = 0, g = 0, n = 0; s.ir(0.8, { freno: 1 }, CON, (a) => { del += carga(a, 0, 1); g += a.gLong; n++; });
  cerca(del / n, FICHA.masa * G * FICHA.pesoDelante + (FICHA.masa * (-g / n) * G * FICHA.alturaCG) / FICHA.entreEjes, 260);
});
test('S03 en curva, el peso pasa a las ruedas de afuera segun masa x g lateral x altura / trocha', () => {
  const s = lanzado(18), e = (a) => ({ gas: a.adelante < 18 ? 0.6 : 0.15, giro: 1 }); s.ir(4, e);
  let izq = 0, g = 0, n = 0; s.ir(2, e, CON, (a) => { izq += carga(a, 0, 2) - carga(a, 1, 3); g += a.gLat; n++; });
  assert.ok(g / n > 0.5, 'gira a la derecha'); // la inclinacion de la carroceria suma un poco mas
  const teoria = (2 * FICHA.masa * (g / n) * G * FICHA.alturaCG) / FICHA.trocha; assert.ok(izq / n > teoria * 0.93 && izq / n < teoria * 1.2, `${izq / n} vs ${teoria}`);
});
test('S04 acelera de 0 a 100 km/h en tiempo de auto de rally sobre ripio', () => {
  const s = nuevo(); let t = 0; while (s.a.adelante < 100 / 3.6) { s.ir(1 / 60, { gas: 1 }); t += 1 / 60; assert.ok(t < 20); }
  console.log(`0-100: ${t.toFixed(2)} s`); assert.ok(t > 3.8 && t < 6);
});
test('S05 la velocidad maxima queda entre 175 y 200 km/h', () => {
  const s = nuevo(); s.ir(40, { gas: 1 }); console.log(`maxima: ${(s.a.adelante * 3.6).toFixed(0)} km/h`); assert.ok(s.a.adelante * 3.6 > 175 && s.a.adelante * 3.6 < 200);
});
test('S06 frena de 100 a 0 cerca de la distancia teorica v2 / (2 mu g)', () => {
  const s = lanzado(100 / 3.6); const z = s.a.z, v = s.a.adelante; let t = 0; while (s.a.adelante > 0.1 && t < 10) { s.ir(1 / 60, { freno: 1 }); t += 1 / 60; }
  const teoria = v ** 2 / (2 * 0.75 * G); console.log(`100-0: ${(s.a.z - z).toFixed(1)} m, teoria ${teoria.toFixed(1)} m`); cerca(s.a.z - z, teoria, teoria * 0.15);
});
test('S07 con menos agarre frena en mas distancia', () => {
  const d = [0.75, 0.4].map((mu) => { const s = lanzado(20, { suelo: plano(mu) }), z = s.a.z; s.ir(12, { freno: s.a.adelante > 0.3 ? 1 : 0 }); return s.a.z - z; });
  assert.ok(d[1] > d[0] * 1.5, d.join(' '));
});
test('S08 la fuerza lateral nunca supera el agarre disponible y llega cerca de el', () => {
  const s = lanzado(20); let max = 0; s.ir(6, { gas: 0.4, giro: 1 }, CON, (a) => { max = Math.max(max, Math.abs(a.gLat)); }); assert.ok(max > 0.6 && max < 0.95, `${max}`);
});
test('S09 en el aire cae con la gravedad y sin fuerzas de neumatico', () => {
  const s = nuevo(); s.ir(1); s.a.py += 4; const y = s.a.py; s.ir(0.5); cerca(y - s.a.py, 0.5 * G * 0.25, 0.12); assert.ok(!s.a.enSuelo); assert.equal(carga(s.a, 0, 1, 2, 3), 0);
});
test('S10 en el aire se conserva el momento angular', () => {
  // Mide solo la carroceria. Las ruedas se descuelgan y se llevan una parte pequena, de ahi el 4 %.
  const s = nuevo(); s.a.py += 60; Object.assign(s.a, { wx: 0.8, wy: 1.5, wz: 0.5 });
  const L = () => { const { q, wx, wy, wz } = s.a, I = FICHA.inercia, v = [I.cabeceo * wx, I.guinada * wy, I.alabeo * wz], [x, y, z, w] = q;
    const t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return [v[0] + w * t[0] + y * t[2] - z * t[1], v[1] + w * t[1] + z * t[0] - x * t[2], v[2] + w * t[2] + x * t[1] - y * t[0]]; };
  s.ir(0.3); const a = L(); s.ir(1.5); const b = L(); for (let i = 0; i < 3; i++) cerca(b[i], a[i], Math.hypot(...a) * 0.04);
});
test('S11 las vueltas del motor corresponden a la velocidad y la marcha', () => {
  const s = lanzado(25); s.ir(1.2, { gas: 0.3 }); const w = s.a.ruedas.reduce((t, r) => t + r.w, 0) / 4; cerca(s.a.motor.rpm, w * s.a.relacion() * RPM, 60);
});
test('S12 el limitador corta el motor cerca de 7500 rpm', () => {
  const s = nuevo(); let max = 0; s.ir(8, { gas: 1 }, MANUAL, (a) => { max = Math.max(max, a.motor.rpm); }); assert.equal(s.a.marcha, 1); assert.ok(max > 7200 && max < 7750, `${max}`); assert.ok(s.a.adelante * 3.6 < 75);
});
test('S13 el turbo tarda en cargar', () => {
  const s = nuevo(); s.ir(1); s.a.motor.w = 4000 / RPM; s.a.marcha = 0; s.ir(0.1, { gas: 1 }, MANUAL); const t1 = s.a.motor.turbo; s.ir(0.9, { gas: 1 }, MANUAL); assert.ok(t1 < 0.5 && s.a.motor.turbo > 0.9, `${t1} ${s.a.motor.turbo}`);
});
test('S14 en neutro el motor sube de vueltas sin mover el auto', () => {
  const s = nuevo(); s.a.cambiar(0); s.ir(1.5, { gas: 0.5 }, MANUAL); assert.ok(s.a.motor.rpm > 5000); assert.ok(s.a.rapidez < 0.05);
});
test('S15 el motor frena el auto al soltar el acelerador, y mas en marcha corta', () => {
  const d = [2, 5].map((m) => { const s = lanzado(16); s.a.marcha = m; s.ir(0.3, {}, MANUAL); const v = s.a.adelante; s.ir(1, {}, MANUAL); return v - s.a.adelante; }); assert.ok(d[0] > d[1] * 1.15 && d[1] > 0.2, d.join(' '));
});
test('S16 no engrana una marcha que pasaria de vueltas el motor, ni reversa andando', () => {
  const s = lanzado(35); s.ir(0.5, { gas: 0.5 }, MANUAL); assert.equal(s.a.cambiar(1), false); assert.equal(s.a.cambiar(-1), false);
});
test('S17 la caja corta la fuerza mientras cambia', () => {
  const s = lanzado(14); s.ir(0.3, { gas: 1 }, MANUAL); const m = s.a.marcha; assert.ok(s.a.cambiar(m + 1)); s.a.avanzar({ gas: 1, freno: 0, mano: 0, direccion: 0 }, 0.03); assert.equal(s.a.embrague, 0); assert.ok(s.a.cambio > 0); s.ir(0.3, { gas: 1 }, MANUAL); assert.ok(s.a.embrague > 0.9);
});
test('S18 sin diferencial central, ambos ejes giran a la misma velocidad media', () => {
  const s = lanzado(15), e = (a) => ({ gas: 0.7, giro: 0.6 }); let peor = 0; s.ir(2, e, CON, ({ ruedas: r }) => { peor = Math.max(peor, Math.abs(r[0].w + r[1].w - r[2].w - r[3].w) / 2); }); assert.ok(peor < 0.6, `${peor} rad/s`);
});
test('S19 el freno de mano bloquea atras y suelta el eje trasero de la transmision', () => {
  const s = lanzado(18); s.ir(0.5, { mano: true }); const r = s.a.ruedas; assert.ok(Math.abs(r[2].w) < 1 && Math.abs(r[3].w) < 1, `${r[2].w}`); assert.ok(r[0].w > 25 && r[1].w > 25);
});
test('S20 con freno de mano el auto rota mucho mas en una curva cerrada', () => {
  const giro = [false, true].map((mano) => { const s = lanzado(14), y = s.a.yaw; let t = 0; s.ir(1.1, { giro: 1, mano }, CON, (a) => { t += a.giro / 60; }); return Math.abs(t); }); console.log(`giro sin/con mano: ${giro.map((x) => (x * 57.3).toFixed(0) + '°').join(' ')}`); assert.ok(giro[1] > giro[0] * 1.2);
});
test('S21 el autoblocante reparte fuerza a la rueda con agarre', () => {
  // Lado izquierdo sobre hielo: con diferencial libre casi no avanzaria.
  const mitad = { altura: () => 0, superficie: (x, z, i, o) => { o.mu = x > 0 ? 0.05 : 0.75; o.rodadura = 0.025; o.relieve = 0; } };
  const libre = { ...FICHA, autoblocante: { precarga: [0, 0], bloqueo: [0, 0] } }, v = [FICHA, libre].map((f) => { const s = nuevo(mitad, f); s.ir(2.5, { gas: 1 }, SIN); return s.a.rapidez; }); console.log(`mitad hielo, autoblocante/libre: ${v.map((x) => (x * 3.6).toFixed(0)).join(' / ')} km/h`); assert.ok(v[0] > v[1] * 1.25);
});
test('S22 las ruedas bloqueadas no dejan doblar', () => {
  // Pisa el freno a fondo sin ayudas y gira: sigue casi derecho. Con ayudas, dobla.
  const lado = [SIN, CON].map((op) => { const s = lanzado(25); s.ir(1.5, { freno: 1, giro: 1 }, op); return Math.abs(s.a.x); }); console.log(`desvio frenando sin/con ayudas: ${lado.map((x) => x.toFixed(1)).join(' / ')} m`); assert.ok(lado[1] > lado[0] * 1.3);
});
test('S23 el resorte se comprime lo que corresponde a la carga', () => {
  const s = nuevo(plano(), { ...FICHA, masa: FICHA.masa }); s.ir(1); const fz = 2000; let n = 0;
  // Fuerza extra repartida: se agrega como aceleracion vertical equivalente en cada cuadro.
  const antes = s.a.ruedas.map((r) => r.sus); for (let i = 0; i < 3000; i++) { s.a.vy -= ((fz / (FICHA.masa - 4 * FICHA.masaRueda)) * 1) / 1000; s.a.avanzar({ gas: 0, freno: 0, mano: 0, direccion: 0 }, 0.001); n++; }
  const k = 2 * (FICHA.suspension.resorte[0] + FICHA.suspension.resorte[1]), dz = s.a.ruedas.reduce((t, r, i) => t + r.sus - antes[i], 0) / 4; cerca(dz, fz / k, 0.004);
});
test('S24 la suspension se calma sin rebotar para siempre', () => {
  const s = nuevo(); s.ir(1); s.a.py += 0.3; let tarde = 0; s.ir(2.5, {}, CON, (a, t) => { if (t > 1.6) tarde = Math.max(tarde, Math.abs(a.y)); }); assert.ok(tarde < 0.012, `${tarde}`);
});
test('S25 una caida fuerte llega al tope de suspension', () => {
  const s = nuevo(); s.ir(1); s.a.py += 1.6; let max = 0, golpe = 0; s.ir(1.5, {}, CON, (a) => { max = Math.max(max, ...a.ruedas.map((r) => r.sus)); golpe = Math.max(golpe, a.caida); }); assert.ok(max > FICHA.suspension.tope && golpe > 0.5, `${max} ${golpe}`); assert.ok(s.a.arribaY > 0.99);
});
test('S26 cuesta abajo rueda solo en neutro; frenado, no se mueve', () => {
  const cuesta = plano(0.75, (x, z) => -0.12 * z), s = nuevo(cuesta); s.a.colocar(0, 0, 0); s.a.cambiar(0); s.ir(3, {}, MANUAL); assert.ok(s.a.adelante > 1.5, `${s.a.adelante}`);
  const q = nuevo(cuesta); q.a.colocar(0, 0, 0); q.ir(1, { freno: 1 }, MANUAL); const z = q.a.z; q.ir(4, { freno: 1 }, MANUAL); assert.ok(Math.abs(q.a.z - z) < 0.05, `${q.a.z - z}`);
});
test('S27 en subida pierde velocidad segun g x seno de la pendiente', () => {
  const d = [0, 0.15].map((p) => { const s = nuevo(plano(0.75, (x, z) => p * z)); s.a.colocar(0, 0, 0); while (s.a.adelante < 15) s.ir(1 / 60, { gas: 1 }); s.a.marcha = 0; s.ir(0.3, {}, MANUAL); const v = s.a.adelante; s.ir(1, {}, MANUAL); return v - s.a.adelante; });
  cerca(d[1] - d[0], G * Math.sin(Math.atan(0.15)), 0.08);
});
test('S28 el resultado no depende del paso de calculo', () => {
  const r = [0.001, 0.0004].map((paso) => { const s = nuevo(plano(), FICHA, paso); s.ir(4, { gas: 1 }); s.ir(2, { gas: 0.3, giro: 0.6 }); s.ir(1, { freno: 0.7 }); return [s.a.x, s.a.z, s.a.adelante]; }); console.log('paso 1 ms / 0,4 ms:', r.map((q) => q.map((x) => x.toFixed(2)).join(' ')).join(' | ')); cerca(r[0][2], r[1][2], 0.4); assert.ok(Math.hypot(r[0][0] - r[1][0], r[0][1] - r[1][1]) < 1.5);
});
test('S29 puede volcar y queda apoyado en el techo sin atravesar el suelo', () => {
  const s = nuevo(); s.ir(1); s.a.py += 1.2; s.a.wz = 5; s.a.vx = -6; s.ir(5); assert.ok(Number.isFinite(s.a.py)); assert.ok(s.a.py > 0.2 && s.a.py < 1.6, `${s.a.py}`); assert.ok(s.a.rapidez < 1.5, `${s.a.rapidez}`);
  s.a.colocar(0, 0, 0); assert.ok(s.a.arribaY > 0.99);
});
test('S30 un choque frontal contra un arbol detiene el auto', () => {
  const s = lanzado(15), o = [{ x: s.a.x, z: s.a.z + 12, r: 0.4 }]; let golpe = 0; s.ir(2, {}, CON, (a) => { golpe = Math.max(golpe, a.golpe); }, o); assert.ok(golpe > 10); assert.ok(s.a.z < o[0].z - 1.8 && Math.abs(s.a.adelante) < 3);
});
test('S31 un choque de costado hace girar el auto', () => {
  const s = lanzado(15), o = [{ x: s.a.x + 1.05, z: s.a.z + 10, r: 0.4 }], y = s.a.yaw; s.ir(1.2, {}, CON, null, o); assert.ok(Math.abs(s.a.yaw - y) > 0.25, `${s.a.yaw - y}`);
});
test('S32 la aerodinamica frena con el cuadrado de la velocidad y carga las ruedas', () => {
  const s = nuevo(); s.ir(30, { gas: 1 }); const v = s.a.adelante; cerca(carga(s.a, 0, 1, 2, 3) - FICHA.masa * G, 0.6 * v * v * (FICHA.aero.cargaDelante + FICHA.aero.cargaDetras), 250);
});
test('S33 al soltar las teclas en un derrape, las ruedas contravolantean solas y el auto se endereza', () => {
  const s = lanzado(18); s.ir(0.5, { giro: 1, mano: true }); assert.ok(s.a.giro < -0.5); let contra = 0, beta = 0; s.ir(3, { gas: 0.3 }, CON, (a) => { contra = Math.max(contra, a.volante); beta = Math.max(beta, Math.abs(a.lateral)); });
  console.log(`contravolante ${(contra * 57.3).toFixed(0)}°, deslizo a ${beta.toFixed(1)} m/s`); assert.ok(contra > 0.05); assert.ok(Math.abs(s.a.giro) < 0.1 && Math.abs(s.a.lateral) < 0.5 && s.a.adelante > 5, `${s.a.giro} ${s.a.lateral} ${s.a.adelante}`);
});
test('S34 cambios automaticos: sube al acelerar y baja al frenar', () => {
  const s = nuevo(); s.ir(12, { gas: 1 }); assert.ok(s.a.marcha >= 4); s.ir(4.5, (a) => ({ freno: a.adelante > 3 ? 1 : 0 })); assert.ok(s.a.marcha <= 2);
});
test('S35 reversa automatica al mantener el freno detenido, y vuelve a primera', () => {
  const s = nuevo(); s.ir(0.5); s.ir(2.5, { freno: 1 }); assert.equal(s.a.marcha, -1); assert.ok(s.a.adelante < -2, `${s.a.adelante}`); s.ir(4, { gas: 1 }); assert.ok(s.a.marcha > 0 && s.a.adelante > 3);
});
test('S36 en manual no cambia solo', () => {
  const s = nuevo(); s.ir(4, { gas: 1 }, MANUAL); assert.equal(s.a.marcha, 1); s.a.cambiar(2); s.ir(1, { gas: 1 }, MANUAL); assert.equal(s.a.marcha, 2);
});
test('S37 retenido en la largada puede acelerar el motor sin moverse', () => {
  const { a, c } = nuevo(); for (let i = 0; i < 120; i++) c.conducir(ent({ gas: 1 }), CON, 1 / 60, null, true); assert.ok(a.rapidez < 0.05); assert.ok(a.motor.rpm > 6500 && a.motor.turbo > 0.9);
});
test('S38 el conductor se comporta igual a 30 y a 144 cuadros por segundo', () => {
  const v = [30, 144].map((fps) => { const { a, c } = nuevo(); for (let i = 0; i < 6 * fps; i++) c.conducir(ent({ gas: 1, giro: i / fps > 4 ? 0.5 : 0 }), CON, 1 / fps); return [a.adelante, a.x]; }); cerca(v[0][0], v[1][0], 0.4); cerca(v[0][1], v[1][1], 0.8);
});
test('S39 calcula al menos 40 veces mas rapido que el tiempo real', () => {
  // El mejor de varios intentos cortos: mide el simulador, no lo ocupado que este el computador.
  const s = nuevo(); let f = 0; for (let k = 0; k < 8; k++) { const t = performance.now(); s.ir(2, { gas: 1, giro: 0.2 }); f = Math.max(f, 2000 / (performance.now() - t)); } console.log(`${f.toFixed(0)} veces tiempo real`); assert.ok(f > 40);
});
test('S40 el auto es simetrico: girar a izquierda y derecha da lo mismo', () => {
  const r = [1, -1].map((giro) => { const s = lanzado(15); s.ir(3, { gas: 0.4, giro }); return s.a; }); cerca(r[0].x, -r[1].x, 0.05); cerca(r[0].z, r[1].z, 0.05); assert.ok(r[0].x < -3, 'derecha es -x');
});
