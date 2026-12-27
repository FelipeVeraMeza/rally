// Reglas del juego sin graficos: ajustes, guardado, copiloto, fantasma, rally, lecciones, logros y editor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACCIONES, conAyudas, DEF, validarAjustes } from '../src/ajustes.js';
import { crearAlmacen } from '../src/almacen.js';
import { CLIMAS, crearAmbiente, HORAS } from '../src/clima.js';
import { crearCopiloto, frase, textoNota } from '../src/copiloto.js';
import { LECCIONES } from '../src/escuela.js';
import { aCSV, comparar, crearGrabador, desempacar, duracion, empacar, interpolar, tiempoEn } from '../src/grabacion.js';
import { crearLogros, LOGROS } from '../src/logros.js';
import { claveMarca, crearMarcas } from '../src/marcas.js';
import { pilotar } from '../src/piloto.js';
import { ponerEn } from '../src/pista.js';
import { ASISTENCIA, crearRally, medalla, minutosDe, MULTA, RALLIES, REFERENCIA, referencia } from '../src/rally.js';
import { crearSesion } from '../src/sesion.js';
import { TRAMOS_BASE } from '../src/tramos.js';
import { codificarTramo, crearTramoPropio, decodificarTramo, limpiarTrazo, revisarTrazado } from '../src/trazado.js';
import { crearPista } from '../src/pista.js';

const deposito = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; }, m }; };
const op = validarAjustes(null), QUIETO = { gas: 0, freno: 0, giro: 0, mano: false };
const s = crearSesion(TRAMOS_BASE[0]), avanzar = (seg, orden) => { const v = []; for (let t = 0; t < seg && s.enCarrera(); t += 1 / 60) for (const e of s.avanzar(1 / 60, typeof orden === 'function' ? orden(t) : orden, op)) v.push({ ...e, t: s.carrera.tiempo }); return v; };
const piloto = () => pilotar(s.auto, s.pista, 1);
s.largar(); const eventos = avanzar(200, piloto), tiempoVuelta = s.carrera.tiempo, vuelta = structuredClone(s.grabador.grabacion), statsVuelta = { ...s.stats };

test('L01 una carrera completa avisa cuenta, largada, controles, notas y meta en orden', () => {
  const tipos = eventos.map((e) => e.tipo); assert.deepEqual(tipos.slice(0, 3), ['cuenta', 'cuenta', 'largada']); assert.equal(tipos.at(-1), 'meta'); assert.equal(tipos.filter((x) => x === 'control').length, 7); assert.ok(tipos.filter((x) => x === 'nota').length >= 10); assert.equal(s.carrera.estado, 'meta');
});
test('L02 lleva la cuenta de metros, velocidad maxima y tiempo fuera del camino', () => { assert.ok(Math.abs(statsVuelta.metros - s.pista.n) < 60, `${statsVuelta.metros}`); assert.ok(statsVuelta.maxima > 25 && statsVuelta.fuera === 0); });
test('L03 el fantasma repite la vuelta con menos de 5 cm de error', () => {
  assert.ok(Math.abs(duracion(vuelta) - tiempoVuelta) < 0.2); const p = desempacar(empacar(vuelta)); let peor = 0; for (let t = 0; t < 100; t += 7.3) { const a = interpolar(vuelta, t), b = interpolar(p, t); peor = Math.max(peor, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)); assert.ok(Math.abs(Math.hypot(...b.q) - 1) < 1e-9); } assert.ok(peor < 0.05, `${peor}`);
});
test('L04 una vuelta guardada pesa menos de 60 KB', () => assert.ok(JSON.stringify(empacar(vuelta)).length < 60000));
test('L05 un fantasma dañado se descarta', () => { for (const x of [null, {}, { v: 1, n: 5, d: 'zz' }, { v: 1, n: 2, d: '%%%' }, { v: 2 }]) assert.equal(desempacar(x), null); });
test('L06 la comparacion muestra donde se gana y se pierde tiempo', () => {
  const lenta = structuredClone(vuelta); lenta.paso = 0.11; const c = comparar(lenta, vuelta), f = c.at(-1); assert.ok(f.dif > tiempoVuelta * 0.09 && f.dif < tiempoVuelta * 0.11); assert.ok(comparar(vuelta, vuelta).every((x) => Math.abs(x.dif) < 1e-6)); assert.ok(tiempoEn(vuelta, 500) > 0 && tiempoEn(vuelta, 1000) > tiempoEn(vuelta, 500));
});
test('L07 la telemetria se exporta en CSV con todos los datos', () => { const f = aCSV(vuelta).split('\n'); assert.equal(f.length, vuelta.n + 1); assert.ok(f[0].startsWith('tiempo_s,x,y,z')); assert.ok(f.every((l) => l.split(',').length === 15 && !l.includes('NaN'))); });
test('L08 la grabacion no depende de los cuadros por segundo', () => { const a = crearGrabador(), b = crearGrabador(), au = { px: 0, py: 0, pz: 0, q: [0, 0, 0, 1], volante: 0, rapidez: 0, marcha: 1, motor: { rpm: 0 } }, c = { gas: 0, freno: 0 }; for (let i = 0; i <= 600; i++) a.anotar(i / 60, au, c, 0); for (let i = 0; i <= 300; i++) b.anotar(i / 30, au, c, 0); assert.equal(a.grabacion.n, b.grabacion.n); });

test('L09 el copiloto canta cada nota una sola vez y antes de la curva', () => {
  const c = crearCopiloto(s.pista), dichas = []; for (let i = 0; i < s.pista.n; i++) { const m = c.mirar(i, 25); if (m.canta) dichas.push([i, m.nota]); } assert.equal(new Set(dichas.map((d) => d[1])).size, dichas.length); assert.ok(dichas.slice(1).every(([i, q]) => s.pista.mod(q.indice - i + 50) > 20 + 50));
});
test('L10 encadena la nota siguiente cuando viene cerca', () => { const q = { tipo: 'curva', derecha: true, grado: 3, hasta: 20 }, z = { tipo: 'curva', derecha: false, grado: 1, hasta: 0 }; assert.equal(frase(q, z), 'Derecha 3 a izquierda 1'); assert.equal(frase({ ...q, hasta: 60 }, z, true), 'Derecha tres, cincuenta, izquierda uno'); });
test('L11 dice si la curva es larga, se cierra o se abre, y avisa lomas y agua', () => { const q = { tipo: 'curva', derecha: false, grado: 2 }; assert.equal(textoNota({ ...q, larga: true, cierra: true }), 'Izquierda 2 larga, se cierra'); assert.equal(textoNota({ ...q, abre: true }), 'Izquierda 2, se abre'); assert.equal(textoNota({ tipo: 'loma' }), 'Loma'); assert.equal(textoNota({ tipo: 'agua' }), 'Vado con agua'); });
test('L12 la anticipacion del copiloto se puede ajustar', () => { const primera = (k) => { const c = crearCopiloto(s.pista), q = s.pista.notas[2]; for (let i = q.indice - 200; ; i++) if (c.mirar(i, 25, k).nota === q) return i; }; assert.ok(primera(1.6) < primera(0.6) - 15); });

test('L13 avisa cuando se maneja en sentido contrario', () => { s.largar(); avanzar(3.2, QUIETO); ponerEn(s.auto, s.pista, 60); s.auto.colocar(s.pista.x[60], s.pista.z[60], s.pista.yaw[60] + Math.PI, 60); assert.ok(avanzar(5, { ...QUIETO, gas: 1 }).some((e) => e.tipo === 'contrario')); });
test('L14 volver al camino suma cinco segundos y no repara el auto', () => { s.largar(); avanzar(4, QUIETO); s.auto.danio.radiador = 0.5; const t = s.carrera.tiempo; assert.ok(s.reaparecer()); assert.ok(Math.abs(s.carrera.tiempo - t - 5) < 1e-9); assert.equal(s.auto.danio.radiador, 0.5); });
test('L15 una carrera nueva parte con el auto y el camino como nuevos', () => { s.largar(); avanzar(6, { ...QUIETO, gas: 1 }); const c = s.decorado.carteles[0]; c.caido = { vx: 1, vz: 0 }; s.auto.danio.motor = 1; s.largar(); assert.equal(s.auto.danio.motor, 0); assert.equal(c.caido, undefined); assert.equal(s.carrera.tiempo, 0); });
test('L16 en la portada el piloto maneja solo y no se queda atascado', () => { s.portada(); ponerEn(s.auto, s.pista, 400); for (let i = 0; i < 600; i++) s.avanzar(1 / 60, QUIETO, op); assert.ok(s.auto.rapidez > 8 && s.auto.enRuta); });

const guiones = {
  frenar: () => (t) => (s.auto.rapidez < 17.5 && !guiones.f ? { ...QUIETO, gas: 1 } : ((guiones.f = true), { ...QUIETO, freno: 1 })),
  mano: () => () => { const o = pilotar(s.auto, s.pista, 1), q = s.pista.notas.find((x) => x.tipo === 'curva' && x.grado <= 2), d = s.pista.mod(s.auto.indice - q.indice + 500) - 500; return d > 4 ? { ...o, mano: d < 14, giro: q.derecha ? 1 : -1, gas: 0.4 } : o; },
};
test('L17 las seis lecciones se pueden aprobar', () => { for (const l of LECCIONES) { s.iniciarLeccion(l); const r = avanzar(90, guiones[l.id]?.() ?? piloto).find((e) => e.tipo === 'leccion'); assert.ok(r?.bien, `${l.id}: ${r?.motivo ?? 'sin resultado'}`); } });
test('L18 una leccion mal hecha explica por que', () => { s.iniciarLeccion(LECCIONES[0]); const r = avanzar(30, { ...QUIETO, gas: 1, giro: 1 }).find((e) => e.tipo === 'leccion'); assert.equal(r?.bien, false); assert.ok(r.motivo.length > 10); });

test('L19 el rally suma los tiempos de todas las etapas', () => { const r = crearRally('corto'); r.anotar(100); r.anotar(110.5); assert.equal(r.total(), 210.5); assert.ok(!r.terminado); r.anotar(90); assert.ok(r.terminado); assert.equal(RALLIES.largo.etapas.length, 6); });
test('L20 la asistencia repara lo elegido, cuesta minutos y pasarse suma segundos', () => {
  const r = crearRally('corto'), a = s.auto; a.reparar(); Object.assign(a.danio, { motor: 1, radiador: 0.5, caja: 1 }); a.combustible = 5; assert.equal(minutosDe(a, 'radiador'), 4); assert.equal(minutosDe(a, 'direccion'), 0);
  let q = r.asistir(a, ['radiador']); assert.deepEqual(q, { minutos: 4, multa: 0 }); assert.equal(a.danio.radiador, 0); assert.equal(a.danio.motor, 1); assert.equal(a.combustible, a.ficha.combustible); q = r.asistir(a, ['motor', 'caja']); assert.equal(q.multa, (27 - ASISTENCIA) * MULTA); assert.equal(r.total(), q.multa);
});
test('L21 en el rally el auto sigue con los daños de la etapa anterior', () => { s.auto.reparar(); s.auto.danio.radiador = 0.4; s.largar({ conservar: true }); assert.equal(s.auto.danio.radiador, 0.4); });
test('L22 la clasificacion ordena al jugador entre siete rivales', () => { const r = crearRally('corto'); r.anotar(REFERENCIA.quebrada); const c = r.clasificacion('Yo'); assert.equal(c.length, 8); assert.ok(c.every((x, i) => x.puesto === i + 1 && (!i || x.tiempo >= c[i - 1].tiempo))); const yo = c.find((x) => x.yo).puesto; assert.ok(yo > 1 && yo < 8); });
test('L23 las medallas dependen del tiempo de referencia del tramo', () => { assert.equal(medalla(90, 100), 'oro'); assert.equal(medalla(101, 100), 'plata'); assert.equal(medalla(117, 100), 'bronce'); assert.equal(medalla(130, 100), null); assert.ok(referencia('quebrada', 'lluvia') > referencia('quebrada')); assert.deepEqual(TRAMOS_BASE.map((d) => d.id).sort(), Object.keys(REFERENCIA).sort()); });

test('L24 los logros se entregan una vez y quedan guardados', () => {
  const d = deposito(), l = crearLogros(crearAlmacen(d)), e = { tipo: 'meta', tramo: 'quebrada', golpes: 0, fuera: 0, ayudas: false, manual: true, clima: 'lluvia', hora: 'noche', medalla: 'oro', maxima: 45, vuelo: 1, metros: 2000, pinchadas: 1, propio: false }, n = l.evento(e).map((x) => x.id);
  for (const id of ['primera', 'limpia', 'oro', 'solo', 'manual', 'noche', 'lluvia', 'vuelo', 'rapido', 'pinchado']) assert.ok(n.includes(id), id); assert.deepEqual(l.evento(e), []); assert.equal(crearLogros(crearAlmacen(d)).historia.hechos.length, n.length); assert.ok(LOGROS.length >= 12);
});

test('L25 la tabla guarda los diez mejores tiempos ordenados, con el fantasma del primero', () => {
  const m = crearMarcas(crearAlmacen(deposito())), k = claveMarca('quebrada', 'seco', 'tarde', true); for (let i = 0; i < 14; i++) m.agregar(k, { tiempo: 150 - i, parciales: [1], nombre: 'Yo', fecha: '2026-12-27' }, i === 13 ? vuelta : null);
  const t = m.tabla(k); assert.equal(t.length, 10); assert.equal(t[0].tiempo, 137); assert.ok(t.every((x, i) => !i || x.tiempo >= t[i - 1].tiempo)); assert.equal(m.fantasma(k).n, vuelta.n); assert.equal(m.agregar(k, { tiempo: 400, parciales: [] }), 0); assert.equal(m.agregar(k, { tiempo: 140.5, parciales: [] }), 5);
});
test('L26 los tiempos con y sin ayudas, con lluvia, de noche y por tipo de manejo van en tablas distintas', () => { const c = [['seco', 'tarde', true], ['seco', 'tarde', false], ['lluvia', 'tarde', true], ['seco', 'noche', true], ['seco', 'tarde', true, 'agil']].map((x) => claveMarca('a', ...x)); assert.equal(new Set(c).size, 5); assert.ok(conAyudas(op)); assert.ok(!conAyudas({ ...op, frenos: false, traccion: false, volante: false })); });

test('L27 un guardado dañado no rompe el juego', () => { const d = deposito(), a = crearAlmacen(d); d.setItem('rally2.ajustes', '{malo'); d.setItem('rally2.marcas.x', '"hola"'); assert.deepEqual(a.leer('ajustes', validarAjustes, validarAjustes(null)), op); assert.deepEqual(crearMarcas(a).tabla('x'), []); d.setItem('rally2.logros', '[1,2]'); assert.equal(crearLogros(a).historia.metros, 0); });
test('L28 sin espacio o sin permiso para guardar, el juego sigue con la memoria', () => { const malo = { getItem() { throw new Error('no'); }, setItem() { throw new Error('lleno'); }, removeItem() { throw new Error('no'); }, key: () => null, length: 0 }, a = crearAlmacen(malo); assert.equal(a.guardar('x', 5), false); assert.ok(a.falla); assert.equal(a.leer('x'), 5); a.borrar('x'); assert.equal(a.leer('x'), null); });
test('L29 todos los datos se pueden exportar, borrar e importar', () => { const a = crearAlmacen(deposito()), b = crearAlmacen(deposito()); a.guardar('ajustes', { dorsal: 12 }); a.guardar('marcas.q', [1]); const t = a.exportar(); assert.ok(b.importar(t)); assert.deepEqual(b.claves(), a.claves()); assert.equal(b.leer('ajustes').dorsal, 12); a.vaciar(); assert.deepEqual(a.claves(), []); for (const x of ['', '{}', '{"juego":"otro"}', 'null']) assert.equal(b.importar(x), false); });
test('L30 los ajustes fuera de rango o ajenos vuelven a un valor valido', () => {
  const r = validarAjustes({ general: 9, campo: -99, idioma: 'xx', frenos: 'si', dorsal: NaN, piloto: '<b>Yo</b>"', teclas: { gas: ['KeyE'], subir: ['KeyE'] }, botones: { gas: 99 }, inventado: 1 }); assert.equal(r.general, 1); assert.equal(r.campo, -15); assert.equal(r.idioma, 'auto'); assert.equal(r.frenos, true); assert.equal(r.dorsal, 7); assert.ok(!/[<>"]/.test(r.piloto)); assert.ok(!('inventado' in r));
  for (const a of ACCIONES) assert.ok(r.teclas[a].length, a); const todas = Object.values(r.teclas).flat(); assert.equal(new Set(todas).size, todas.length); assert.equal(Object.keys(validarAjustes(null)).length, Object.keys(DEF).length + 3);
});

const circulo = (r, n = 200) => Array.from({ length: n }, (_, i) => [Math.sin((i / n) * 6.2832) * r * (1 + 0.15 * Math.sin((i / n) * 18.85)), Math.cos((i / n) * 6.2832) * r]);
test('L31 el editor limpia el trazo y arma un tramo que el piloto puede terminar', () => {
  const p = limpiarTrazo(circulo(170)); assert.equal(revisarTrazado(p), null); const q = crearSesion(crearTramoPropio({ nombre: 'Prueba', puntos: p })); q.largar(); for (let t = 0; t < 150 && q.enCarrera(); t += 1 / 60) q.avanzar(1 / 60, pilotar(q.auto, q.pista, 0.9), op); assert.equal(q.carrera.estado, 'meta'); assert.ok(q.stats.fuera < 0.5);
});
test('L32 el editor rechaza trazados imposibles y dice por que', () => { const ocho = Array.from({ length: 200 }, (_, i) => { const a = (i / 200) * 6.2832; return [Math.sin(a) * 250, Math.sin(2 * a) * 150]; }); assert.match(revisarTrazado(limpiarTrazo(ocho)), /cruza/); assert.match(revisarTrazado(limpiarTrazo(circulo(20))), /corto/); assert.match(revisarTrazado(limpiarTrazo(circulo(480))), /borde/); assert.match(revisarTrazado(null), /corto/); });
test('L33 un tramo propio se comparte como texto, y un texto dañado se rechaza', () => { const d = crearTramoPropio({ nombre: 'Ñandú', puntos: limpiarTrazo(circulo(170)), superficie: 'nieve', paisaje: 'nevado' }), r = decodificarTramo(codificarTramo(d)); assert.deepEqual(r, d); for (const x of ['', 'hola', btoa('{}'), btoa('{"puntos":[[1,2]]}')]) assert.equal(decodificarTramo(x), null); });

test('L34 hay cuatro horas y tres climas con luz y visibilidad distintas', () => { assert.equal(Object.keys(HORAS).length, 4); assert.equal(Object.keys(CLIMAS).length, 3); const seco = crearAmbiente('tarde', 'seco'), ll = crearAmbiente('tarde', 'lluvia'), n = crearAmbiente('tarde', 'niebla'), noche = crearAmbiente('noche', 'seco'); assert.ok(ll.fuerza < seco.fuerza && ll.lluvia === 1 && n.vista < seco.vista * 0.3 && noche.faros && noche.fuerza < seco.fuerza / 4); assert.ok(crearAmbiente('manana', 'lluvia', true).nieva); });
test('L35 con lluvia el agarre baja en la sesion', () => { s.portada(); const o = {}, i = 200, en = () => s.pista.superficie(s.pista.x[i], s.pista.z[i], i, o).mu, seco = en(); s.cambiarAmbiente(crearAmbiente('tarde', 'lluvia')); assert.ok(en() < seco * 0.95); s.cambiarAmbiente(crearAmbiente('tarde', 'seco')); assert.ok(Math.abs(en() - seco) < 1e-9); });
test('L36 el oro de cada tramo se puede conseguir, con los dos tipos de manejo', () => {
  const real = validarAjustes({ manejo: 'real' }), dar = (q, ritmo, aj) => { q.largar(); for (let t = 0; t < 260 && q.enCarrera(); t += 1 / 60) q.avanzar(1 / 60, pilotar(q.auto, q.pista, ritmo), aj); return q.carrera.tiempo; };
  assert.equal(medalla(dar(s, 1.12, real), referencia('quebrada')), 'oro'); for (const d of TRAMOS_BASE) { const x = dar(crearSesion(d), 1, op); assert.equal(medalla(x, referencia(d.id, 'seco', 0, 'agil')), 'oro', `${d.id} ${x}`); }
});
