// Usa mandos simulados con los identificadores que entrega el navegador para cada modelo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearEntrada, leerEjes, leerMando, NOMBRES, tipoDeMando } from '../src/entrada.js';
import { asignar, validarAjustes } from '../src/ajustes.js';
import { crearVibracion } from '../src/vibracion.js';
import { crearSimulador } from '../src/simulador.js';
import { crearConductor, OPCIONES } from '../src/mandos.js';

const PS5 = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', PS4 = 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', XBOX = 'Xbox 360 Controller (XInput STANDARD GAMEPAD)';
const crear = (id = PS5, mapping = 'standard') => ({ id, mapping, connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
const pulsar = (g, i, v = 1) => { g.buttons[i] = { pressed: v > 0.1, value: v }; };
function montar(g, maneja = () => true, extra = {}) {
  const ventana = new EventTarget(), acciones = [], avisos = [], caja = { g };
  const e = crearEntrada({ manejando: maneja, accion: (a) => acciones.push(a), conexion: (...a) => avisos.push(a), ventana, mandos: () => [null, caja.g], ...extra });
  const tecla = (tipo, code) => ventana.dispatchEvent(Object.assign(new Event(tipo, { cancelable: true }), { code }));
  return { e, acciones, avisos, caja, tecla };
}
const suelo = { altura: () => 0, superficie: (x, z, i, o) => { o.mu = 0.75; o.rodadura = 0.025; o.relieve = 0; } };

test('M01 reconoce los mandos de PS5, PS4 y Xbox', () => {
  assert.equal(tipoDeMando(PS5), 'ps5'); assert.equal(tipoDeMando(PS4), 'ps4'); assert.equal(tipoDeMando('054c-05c4-Wireless Controller'), 'ps4'); assert.equal(tipoDeMando('DualSense Edge (Vendor: 054c Product: 0df2)'), 'ps5'); assert.equal(tipoDeMando(XBOX), 'xbox');
});
test('M02 los gatillos aceleran y frenan de forma gradual', () => {
  const g = crear(); pulsar(g, 7, 0.5); pulsar(g, 6, 0.25); const r = leerMando(g); assert.ok(Math.abs(r.gas - 0.5) < 0.02 && Math.abs(r.freno - 0.234) < 0.02); pulsar(g, 7, 1); assert.equal(leerMando(g).gas, 1); pulsar(g, 7, 0.02); assert.equal(leerMando(g).gas, 0);
});
test('M03 la palanca dobla de forma gradual y no se mueve sola', () => {
  const g = crear(), en = (x) => { g.axes[0] = x; return leerMando(g).giro; }; assert.equal(en(0.08), 0); assert.equal(en(-0.08), 0); assert.ok(en(0.5) > 0.2 && en(0.5) < 0.5); assert.equal(en(1), 1); assert.equal(en(-1), -1);
});
test('M04 cada boton actua una sola vez mientras se mantiene apretado', () => {
  const m = montar(crear()); m.e.sondear(); for (const i of [5, 4, 3, 2, 8, 9]) { pulsar(m.caja.g, i); m.e.sondear(); m.e.sondear(); pulsar(m.caja.g, i, 0); m.e.sondear(); } assert.deepEqual(m.acciones, ['subir', 'bajar', 'reaparecer', 'camara', 'telemetria', 'pausa']);
});
test('M05 la equis es freno de mano al manejar', () => { const m = montar(crear()); assert.equal(m.e.leer().mano, false); pulsar(m.caja.g, 0); assert.equal(m.e.leer().mano, true); });
test('M06 el mando se sigue leyendo aunque no se este manejando', () => { const m = montar(crear(), () => false); m.e.sondear(); pulsar(m.caja.g, 9); m.e.sondear(); pulsar(m.caja.g, 13); m.e.sondear(); assert.deepEqual(m.acciones, ['pausa', 'abajo']); });
test('M07 teclado y mando funcionan a la vez', () => {
  const m = montar(crear()); m.e.sondear(); m.tecla('keydown', 'ArrowUp'); m.caja.g.axes[0] = -1; const r = m.e.leer(); assert.equal(r.gas, 1); assert.equal(r.giro, -1); m.tecla('keyup', 'ArrowUp'); assert.equal(m.e.leer().gas, 0);
});
test('M08 avisa al conectar y desconectar, y no deja el acelerador pegado', () => {
  const m = montar(crear()); pulsar(m.caja.g, 7); m.e.sondear(); assert.equal(m.avisos[0][0], true); assert.equal(m.e.leer().gas, 1); m.caja.g = null; m.e.sondear(); assert.deepEqual(m.avisos[1], [false, 'Mando de PS5', true]); assert.equal(m.e.leer().gas, 0); assert.equal(m.e.tipo(), 'teclado');
});
test('M09 vibra mas al derrapar y fuerte al chocar, y nada en reposo', () => {
  const a = crearSimulador(suelo), c = crearConductor(a), v = crearVibracion(), ir = (s, e) => { let r; for (let i = 0; i < s * 60; i++) { c.conducir({ gas: 0, freno: 0, giro: 0, mano: false, ...e }, OPCIONES, 1 / 60); r = v(a, 1 / 60); } return r; };
  const quieto = ir(1, {}); assert.ok(quieto.fuerte + quieto.debil < 0.01); ir(4, { gas: 1 }); const recto = ir(0.3, { gas: 0.2 }), derrape = ir(0.5, { giro: 1, mano: true }); assert.ok(derrape.debil > recto.debil * 2, `${derrape.debil} ${recto.debil}`);
  a.golpe = 9; assert.ok(v(a, 1 / 60).fuerte > 0.8); a.golpe = 0; let f; for (let i = 0; i < 60; i++) f = v(a, 1 / 60).fuerte; assert.ok(f < 0.05);
});
test('M10 muestra los botones del aparato que se esta usando', () => {
  const m = montar(crear(PS4)); assert.equal(m.e.nombre('reaparecer'), 'R'); m.e.sondear(); assert.equal(m.e.nombre('reaparecer'), '△'); assert.equal(m.e.nombre('telemetria'), 'Share'); m.tecla('keydown', 'KeyW'); assert.equal(m.e.nombre('reaparecer'), 'R'); pulsar(m.caja.g, 7); m.e.sondear(); assert.equal(m.e.nombre('gas'), 'R2');
  for (const k of ['ps5', 'ps4', 'xbox']) assert.ok(NOMBRES[k].botones.length >= 16);
});
test('M11 medio gatillo acelera menos y media palanca dobla menos', () => {
  const correr = (gas, giro) => { const a = crearSimulador(suelo), c = crearConductor(a), g = crear(); pulsar(g, 7, gas); for (let i = 0; i < 180; i++) c.conducir(leerMando(g), OPCIONES, 1 / 60); const v = a.adelante; g.axes[0] = giro; let t = 0; for (let i = 0; i < 90; i++) { c.conducir(leerMando(g), OPCIONES, 1 / 60); t += a.giro / 60; } return [v, Math.abs(t)]; };
  const [todo, medio] = [correr(1, 0), correr(0.5, 0)], [lleno, mitad] = [correr(0.6, 1), correr(0.6, 0.5)]; assert.ok(medio[0] < todo[0] * 0.85, `${medio[0]} ${todo[0]}`); assert.ok(mitad[1] < lleno[1] * 0.8 && mitad[1] > 0.1, `${mitad[1]} ${lleno[1]}`);
});
test('M12 un mando que el navegador no reconoce avisa y no mueve el auto', () => { const m = montar(crear('054c-0ce6-raro', '')); pulsar(m.caja.g, 7); m.e.sondear(); assert.equal(m.avisos[0][2], false); assert.equal(m.e.leer().gas, 0); assert.deepEqual(m.acciones, []); });
test('M13 cualquier tecla se puede cambiar, y si estaba ocupada se intercambian', () => {
  const a = validarAjustes(null); a.teclas = asignar(a.teclas, 'mano', 'KeyE'); assert.equal(a.teclas.mano[0], 'KeyE'); assert.deepEqual(a.teclas.subir, ['Space']); assert.deepEqual(validarAjustes(a).teclas, a.teclas);
  const m = montar(null, () => true, { ajustes: () => a }); m.tecla('keydown', 'KeyE'); assert.equal(m.e.leer().mano, true); m.tecla('keydown', 'Space'); assert.deepEqual(m.acciones, ['subir']); assert.equal(m.e.nombre('mano'), 'E');
});
test('M14 cualquier boton del mando se puede cambiar', () => {
  const a = validarAjustes(null); a.botones = asignar(a.botones, 'mano', 1); assert.equal(a.botones.embrague, 0); const m = montar(crear(), () => true, { ajustes: () => a }); m.e.sondear(); pulsar(m.caja.g, 0); assert.equal(m.e.leer().mano, false); pulsar(m.caja.g, 1); assert.equal(m.e.leer().mano, true);
});
test('M15 al configurar, la siguiente tecla o boton se captura sin ejecutar su accion', () => {
  const m = montar(crear(), () => false), r = []; m.e.sondear(); m.e.capturar((x) => r.push(x)); m.tecla('keydown', 'KeyC'); m.e.capturar((x) => r.push(x)); pulsar(m.caja.g, 9); m.e.sondear(); assert.deepEqual(r, [{ tecla: 'KeyC' }, { boton: 9 }]); assert.deepEqual(m.acciones, []);
});
test('M16 un volante no estandar funciona despues de calibrarlo', () => {
  const id = 'Volante USB', a = validarAjustes({ ejes: { [id]: { giro: { eje: 0, desde: 0, hasta: 0.8 }, gas: { eje: 2, desde: 1, hasta: -1 }, freno: { eje: 5, desde: 1, hasta: -1 } } } }), g = crear(id, ''); g.axes = [0.4, 0, 0, 0, 0, 1];
  const m = montar(g, () => true, { ajustes: () => a }); m.e.sondear(); assert.equal(m.avisos[0][2], true); const r = m.e.leer(); assert.ok(Math.abs(r.giro - 0.5) < 1e-9 && Math.abs(r.gas - 0.5) < 1e-9 && r.freno === 0); assert.deepEqual(validarAjustes({ ejes: { x: { giro: 1 } } }).ejes, {}); g.axes[0] = 2; assert.equal(leerEjes(g, a.ejes[id]).giro, 1);
});
test('M17 la palanca derecha es un freno de mano gradual', () => { const g = crear(); g.axes[3] = 0.55; const r = leerMando(g); assert.ok(r.mano > 0.4 && r.mano < 0.6); g.axes[3] = 0.1; assert.equal(leerMando(g).mano, false); });
test('M18 la zona muerta se puede ajustar', () => { const g = crear(); g.axes[0] = 0.15; assert.equal(leerMando(g, undefined, 0.2).giro, 0); assert.ok(leerMando(g, undefined, 0.04).giro > 0); });
test('M19 reiniciar pide mantener el boton, para no perder la vuelta por accidente', () => {
  let ahora = 1000; const m = montar(crear(), () => true, { reloj: () => ahora }); m.e.sondear(); m.tecla('keydown', 'Backspace'); ahora += 300; m.e.sondear(); m.tecla('keyup', 'Backspace'); ahora += 900; m.e.sondear(); assert.deepEqual(m.acciones, []);
  pulsar(m.caja.g, 12); m.e.sondear(); ahora += 700; m.e.sondear(); assert.deepEqual(m.acciones, ['reiniciar']);
});
test('M20 en los menus la cruceta y la palanca recorren las opciones', () => {
  let ahora = 0; const m = montar(crear(), () => false, { reloj: () => (ahora += 1000) }); m.e.sondear(); for (const i of [12, 13, 14, 15, 0, 1]) { pulsar(m.caja.g, i); m.e.sondear(); pulsar(m.caja.g, i, 0); m.e.sondear(); } assert.deepEqual(m.acciones, ['arriba', 'abajo', 'izquierda', 'derecha', 'aceptar', 'volver']); m.caja.g.axes[1] = 1; m.e.sondear(); assert.equal(m.acciones.at(-1), 'abajo');
});
