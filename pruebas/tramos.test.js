// Comprueba cada tramo del juego, uno por uno.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TRAMOS_BASE } from '../src/tramos.js';
import { crearPista, ponerEn, situar } from '../src/pista.js';
import { crearDecorado, crearObstaculos } from '../src/decorado.js';
import { crearSimulador } from '../src/simulador.js';
import { crearConductor, OPCIONES } from '../src/mandos.js';
import { crearCarrera, SALIDA } from '../src/carrera.js';
import { pilotar } from '../src/piloto.js';
import { formatoTiempo } from '../src/util.js';

const todos = TRAMOS_BASE.map((d) => { const p = crearPista(d), k = crearDecorado(p); return { d, p, k, o: crearObstaculos([...k.arboles, ...k.rocas, ...k.carteles]) }; });

function vuelta({ p, o }, ritmo, lluvia = 0) {
  const auto = crearSimulador(p), c = crearConductor(auto), k = crearCarrera(p); p.lluvia = lluvia; ponerEn(auto, p, SALIDA); k.iniciar(); let fuera = 0, golpes = 0, vmax = 0;
  for (let t = 0; t < 600 && k.estado !== 'meta'; t += 1 / 60) { c.conducir(pilotar(auto, p, ritmo), OPCIONES, 1 / 60, o.cerca(auto.x, auto.z), k.estado === 'cuenta'); situar(auto, p, 1 / 60); k.avanzar(auto, 1 / 60); if (!auto.enRuta) fuera += 1 / 60; if (auto.golpe > 1) golpes++; vmax = Math.max(vmax, auto.rapidez * 3.6); }
  p.lluvia = 0; p.restaurar(); return { auto, k, fuera, golpes, vmax };
}

test('T01 hay al menos cinco tramos distintos y uno de mas de 5 km', () => { assert.ok(todos.length >= 5); assert.ok(todos.some(({ p }) => p.n > 5000)); assert.equal(new Set(TRAMOS_BASE.map((d) => d.id)).size, todos.length); });
test('T02 ningun tramo se cruza consigo mismo ni se sale del mapa', () => { for (const { d, p } of todos) for (let i = 0; i < p.n; i += 4) { assert.ok(Math.max(Math.abs(p.x[i]), Math.abs(p.z[i])) < p.mundo / 2 - 60, d.id); for (let j = i + 90; j < p.n; j += 4) if (p.n - (j - i) >= 90) assert.ok((p.x[i] - p.x[j]) ** 2 + (p.z[i] - p.z[j]) ** 2 > 900, d.id); } });
test('T03 ningun arbol, roca o cartel queda sobre el camino', () => { for (const { d, p, k } of todos) for (const q of [...k.arboles, ...k.rocas, ...k.carteles]) assert.ok(p.ubicar(q.x, q.z).distancia > p.mitad + 1.5, d.id); });
for (const t of todos) test(`T04 el piloto completa ${t.d.nombre} sin salirse ni chocar`, () => {
  const r = vuelta(t, 0.92); console.log(`${t.d.nombre}: ${t.p.n} m, ${formatoTiempo(r.k.tiempo)}, max ${r.vmax.toFixed(0)} km/h, fuera ${r.fuera.toFixed(1)} s, desgaste ${(r.auto.ruedas[2].desgaste * 100).toFixed(1)} %, combustible ${(26 - r.auto.combustible).toFixed(2)} kg`);
  assert.equal(r.k.estado, 'meta'); assert.ok(r.fuera < 0.5, `fuera ${r.fuera}`); assert.equal(r.golpes, 0); assert.ok(r.auto.ruedas.every((q) => !q.pinchada));
});
test('T05 cada tramo tiene su superficie y algunos cambian en el camino', () => { const usa = new Set(todos.flatMap(({ p }) => [...p.tipo])); assert.equal(usa.size, 6); assert.ok(todos.filter(({ p }) => new Set(p.tipo).size > 1).length >= 3); });
test('T06 las curvas tienen peralte hacia adentro', () => { for (const { d, p } of todos) { let bien = 0, mal = 0; for (let i = 0; i < p.n; i += 3) if (Math.abs(p.curvatura[i]) > 0.02) { const L = (q) => p.altura(p.x[i] + Math.cos(p.yaw[i]) * q, p.z[i] - Math.sin(p.yaw[i]) * q); (L(2.5) - L(-2.5)) * p.curvatura[i] > 0 ? bien++ : mal++; } assert.ok(bien > mal * 8, `${d.id} ${bien} ${mal}`); } });
test('T07 los baches y las cunetas son mas bajos que el camino', () => { for (const { p } of todos) { const h = (x, z, i) => p.superficie(x, z, i, {}).relieve; for (const b of p.baches) assert.ok(h(b.x, b.z, b.i) < -0.01); const i = 300, d = p.mitad + 1.4, x = p.x[i] + Math.cos(p.yaw[i]) * d, z = p.z[i] - Math.sin(p.yaw[i]) * d; assert.ok(h(x, z, i) < -0.03); } });
test('T08 los vados tienen agua y estan en zonas rectas', () => { const con = todos.filter(({ p }) => p.vados.length); assert.ok(con.length >= 2); for (const { p } of con) for (const v of p.vados) { assert.ok(p.superficie(p.x[v], p.z[v], v, {}).agua > 0.15); assert.ok(Math.abs(p.curvatura[v]) < 0.02); } });
test('T09 cada pasada profundiza la huella, y se puede restaurar', () => { const t = todos[0], i = 500, h = () => t.p.superficie(t.p.x[i] + Math.cos(t.p.yaw[i]) * 0.85, t.p.z[i] - Math.sin(t.p.yaw[i]) * 0.85, i, {}).relieve, a = h(); for (let k = 0; k < 200; k++) t.p.gastar(i, 0.0005); assert.ok(h() < a - 0.03); for (let k = 0; k < 9999; k++) t.p.gastar(i, 0.01); assert.ok(t.p.surco[i] <= 0.0901); t.p.restaurar(); assert.ok(Math.abs(h() - a) < 1e-6); });
test('T10 la lluvia quita agarre, sobre todo en asfalto, y la vuelta es mas lenta', () => { const p = todos.find((t) => t.d.id === 'costanera'); const seco = vuelta(p, 0.9), agua = vuelta(p, 0.9, 1); console.log(`costanera seco/lluvia: ${formatoTiempo(seco.k.tiempo)} / ${formatoTiempo(agua.k.tiempo)}`); assert.equal(agua.k.estado, 'meta'); assert.ok(agua.k.tiempo > seco.k.tiempo + 5); });
test('T11 las notas incluyen lomas y agua, y dicen si la curva es larga, se cierra o se abre', () => { const n = todos.flatMap(({ p }) => p.notas); for (const f of [(q) => q.tipo === 'loma', (q) => q.tipo === 'agua', (q) => q.larga, (q) => q.cierra, (q) => q.abre, (q) => q.hasta > 0]) assert.ok(n.some(f), String(f)); });
test('T12 el terreno no tiene escalones en ningun tramo', () => { for (const { d, p } of todos) { let s = 0; const h = (q) => p.altura(p.x[p.mod(q)], p.z[p.mod(q)]); for (let i = 0; i < p.n; i++) s = Math.max(s, Math.abs(h(i) - 2 * h(i + 1) + h(i + 2))); assert.ok(s < 0.06, `${d.id} ${s}`); } });
