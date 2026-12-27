import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const RAIZ = new URL('../', import.meta.url), leer = (f) => readFileSync(new URL(f, RAIZ), 'utf8');

test('D01 hay exactamente 200 requerimientos y cada uno cita pruebas que existen', () => {
  const archivos = ['pruebas/', 'pruebas/navegador/'].flatMap((c) => readdirSync(new URL(c, RAIZ)).filter((f) => f.endsWith('.test.js')).map((f) => c + f));
  const codigos = new Set(archivos.flatMap((f) => [...leer(f).matchAll(/^(?:for .*)?(?:test|prueba)\(['`]([A-Z]\d\d) /gm)].map((m) => m[1])));
  const filas = [...leer('REQUISITOS.md').matchAll(/^\| (RN?F)-(\d{3}) \| (.+?) \| (.+?) \|$/gm)], de = (t) => filas.filter((f) => f[1] === t);
  assert.equal(filas.length, 200); assert.ok(de('RF').length > 100 && de('RNF').length > 50);
  assert.equal(new Set(filas.map((f) => f[3])).size, 200, 'hay repetidos');
  for (const t of ['RF', 'RNF']) de(t).forEach((f, i) => assert.equal(+f[2], i + 1, `${t}-${f[2]}`));
  const citadas = new Set(); for (const [, t, n, , p] of filas) for (const c of p.split(', ')) { citadas.add(c); assert.ok(codigos.has(c), `${t}-${n}: no existe ${c}`); }
  assert.deepEqual([...codigos].filter((c) => !citadas.has(c)), [], 'pruebas sin requerimiento');
});
