// El auto se deja manejar por una persona, con teclado o con mando.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validarAjustes } from '../src/ajustes.js';
import { FICHA } from '../src/ficha.js';
import { crearConductor, MANEJO } from '../src/mandos.js';
import { crearSesion } from '../src/sesion.js';
import { crearSimulador } from '../src/simulador.js';
import { TRAMOS_BASE } from '../src/tramos.js';
import { crearPersona, manejar } from './persona.js';

const S = TRAMOS_BASE.map((d) => crearSesion(d)), con = validarAjustes(null), real = validarAjustes({ manejo: 'real' }), sin = validarAjustes({ volante: false, traccion: false, frenos: false }), G = 180 / Math.PI, dif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)) * G;
// Parte a fondo y toca una flecha entre dos instantes. Devuelve cuantos grados gira, y cuantos devuelve en el segundo que sigue.
const toque = (s, desde, hasta, op, lado = 1) => {
  s.largar(); const a = s.auto; let t = 0, yaw = null, rebote = 0, max = 0;
  while (t < hasta + 1.2) { const corre = s.carrera.estado === 'corriendo'; if (corre) { yaw ??= a.yaw; t += 1 / 60; } s.avanzar(1 / 60, { gas: 1, freno: 0, giro: corre && t > desde && t < hasta ? lado : 0, mano: false, digital: true }, op); if (a.golpe > 2) break; /* solto el volante y choco fuera del camino */ if (yaw !== null) { const g = -dif(a.yaw, yaw) * lado; max = Math.max(max, Math.abs(g)); if (t > hasta) rebote = Math.max(rebote, max - g); } }
  return { grados: max, rebote };
};

test('H01 al partir a fondo sin tocar el volante, el auto sale derecho', () => { for (const op of [con, real]) for (const s of S) { const r = toque(s, 9, 1.5, op); assert.ok(r.grados < 5, `${s.pista.def.id} ${r.grados}`); } });
test('H02 un toque corto de una tecla gira poco el auto, y no rebota hacia el otro lado', () => { for (const [op, nombre] of [[con, 'agil'], [real, 'real']]) for (const s of S) for (const [d, h, tope] of [[0, 0.25, 14], [1, 1.25, 14], [2, 2.5, op === con ? 27 : 20]]) { const r = toque(s, d, h, op); assert.ok(r.grados > 1 && r.grados < tope && r.rebote < 3, `${nombre} ${s.pista.def.id} ${d}-${h}: ${r.grados.toFixed(1)} grados, rebote ${r.rebote.toFixed(1)}`); } });
test('H03 sin ayudas, un toque corto de una tecla tampoco descontrola el auto', () => { for (const s of S) { const r = toque(s, 1, 1.25, sin); assert.ok(r.grados < 18, `${s.pista.def.id} ${r.grados}`); } });
const recorrer = (nombre, palanca) => { for (const op of [con, real]) for (const s of S) { const r = manejar(s, op, crearPersona(s.pista, { palanca }), 40); console.log(`${op.manejo} ${s.pista.def.id} ${nombre}: fuera ${(r.fuera * 100).toFixed(1)} %, media ${r.media.toFixed(0)} km/h`); assert.equal(r.trompos, 0, s.pista.def.id); assert.ok(r.fuera < 0.06, `${s.pista.def.id} ${r.fuera}`); assert.ok(r.media > 40); } };
test('H04 una persona con teclado se mantiene en el camino en los seis tramos, sin trompos', () => recorrer('teclado', false));
test('H05 una persona con la palanca de un mando se mantiene en el camino en los seis tramos, sin trompos', () => recorrer('palanca', true));
test('H06 con ayudas, las ruedas patinan poco al partir y el auto va casi derecho', () => {
  for (const s of S.filter((q) => ['quebrada', 'costanera', 'salar'].includes(q.pista.def.id))) {
    const a = s.auto, h = crearPersona(s.pista); s.largar(); let t = 0, patina = 0, n = 0, lado = 0, m = 0;
    while (t < 25) { s.avanzar(1 / 60, h(a, 1 / 60), con); if (s.carrera.estado !== 'corriendo') continue; t += 1 / 60; if (t < 3) { n++; patina += a.ruedas.reduce((q, w) => q + Math.max(0, w.w * a.ficha.radio - Math.max(a.adelante, 1)) * 0.9, 0); } if (a.adelante > 4) { m++; lado += Math.abs(Math.atan2(a.lateral, a.adelante)) * G; } }
    console.log(`${s.pista.def.id}: patina ${(patina / n).toFixed(0)} km/h al partir, de lado ${(lado / m).toFixed(1)} grados`); assert.ok(patina / n < 13 && lado / m < 5, `${s.pista.def.id} ${patina / n} ${lado / m}`);
  }
});
test('H07 parte bien con la direccion a fondo, para volver al camino despues de salirse', () => { const s = S[0], a = s.auto; for (const lado of [1, -1]) { s.largar(); let t = 0; while (t < 3) { const corre = s.carrera.estado === 'corriendo'; if (corre) t += 1 / 60; s.avanzar(1 / 60, { gas: 1, freno: 0, giro: lado, mano: false, digital: true }, con); } assert.ok(a.rapidez > 4.5, `${a.rapidez}`); } });
test('H08 al mantener la flecha acelerando el auto dobla fuerte, y mas en el manejo agil', () => {
  const suelo = { altura: () => 0, superficie: (x, z, i, o) => { o.mu = 0.8; o.rodadura = 0.022; o.relieve = 0; o.forma = 0; o.agua = 0; } };
  const [agil, serio] = ['agil', 'real'].map((manejo) => [30, 50, 72].map((v) => { const a = crearSimulador(suelo, FICHA), c = crearConductor(a), ir = (giro) => c.conducir({ gas: 1, freno: 0, giro, mano: false, digital: true }, { ayudas: true, automatico: true, manejo }, 1 / 60); a.adherencia = MANEJO[manejo].adherencia; while (a.adelante * 3.6 < v) ir(0); let g = 0, lado = 0; for (let i = 0; i < 60; i++) { ir(1); g -= (a.giro / 60) * G; lado = Math.max(lado, Math.abs(Math.atan2(a.lateral, a.adelante)) * G); } assert.ok(lado < 15, `${manejo} ${v} de lado ${lado}`); return g; }));
  console.log(`grados en 1 s a 30, 50 y 72 km/h: agil ${agil.map((x) => x.toFixed(0)).join(' / ')}, real ${serio.map((x) => x.toFixed(0)).join(' / ')}`); assert.ok(agil[0] > 45 && agil[1] > 38 && agil[2] > 30); assert.ok(serio[0] > 24 && serio[1] > 20 && serio[2] > 17);
});
