import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('D01 hay al menos 200 requerimientos y cada uno marcado como Probado cita pruebas que existen', () => {
  const codigos = new Set(['simulador', 'juego', 'mando', 'documento'].flatMap((f) => [...leer(`./${f}.test.js`).matchAll(/^test\('([SCMD]\d\d) /gm)].map((m) => m[1])));
  const filas = [...leer('../REQUISITOS.md').matchAll(/^\| (\d{3}) \| (.+?) \| (.+?) \| (.*?) ?\|$/gm)];
  assert.ok(filas.length >= 200, `${filas.length}`);
  assert.equal(new Set(filas.map((f) => f[2])).size, filas.length, 'hay repetidos');
  filas.forEach(([, n, texto, estado, prueba], i) => {
    assert.equal(+n, i + 1); assert.match(estado, /^(Probado|Revisado|Hecho|Pendiente \(fase [2-6]\))$/);
    assert.equal(estado === 'Probado', prueba !== '', texto);
    if (prueba) for (const c of prueba.split(', ')) assert.ok(codigos.has(c), `${n}: no existe ${c}`);
  });
});
