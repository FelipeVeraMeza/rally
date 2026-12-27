// Copiloto: decide que nota cantar, cuando y con que palabras.
import { t } from './idioma.js';

const NUMERO = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco'], DISTANCIA = { 50: 'cincuenta', 100: 'cien', 150: 'ciento cincuenta', 200: 'doscientos' };

export function textoNota(q, hablado = false) {
  if (q.tipo === 'loma') return t('Loma');
  if (q.tipo === 'agua') return t('Vado con agua');
  const p = [t(q.derecha ? 'Derecha' : 'Izquierda'), hablado ? t(NUMERO[q.grado]) : q.grado];
  if (q.larga) p.push(t('larga'));
  return p.join(' ') + (q.cierra ? `, ${t('se cierra')}` : q.abre ? `, ${t('se abre')}` : '');
}
// Une dos notas: muy cerca, "a"; mas lejos, con los metros redondeados de a 50.
export function frase(q, sigue = null, hablado = false) {
  const una = textoNota(q, hablado); if (!sigue) return una;
  const m = Math.min(200, Math.round(q.hasta / 50) * 50);
  return m < 50 ? `${una} ${t('a')} ${textoNota(sigue, hablado).toLowerCase()}` : `${una}, ${hablado ? t(DISTANCIA[m]) : m}, ${textoNota(sigue, hablado).toLowerCase()}`;
}

export function crearCopiloto(pista) {
  const { notas, n, mod } = pista; let dicha = null, unida = null;
  const falta = (q, i) => mod(q.indice - i + n / 2) - n / 2;
  return {
    reiniciar() { dicha = unida = null; },
    // Devuelve la nota que se muestra, la que viene despues y la frase nueva, si hay que cantarla.
    mirar(indice, rapidez, anticipo = 1) {
      const antes = 22 + rapidez * 2.5 * anticipo; let k = -1, metros = Infinity;
      notas.forEach((q, j) => { const f = falta(q, indice); if (f > -q.largo * 0.55 && f < antes && f < metros) { k = j; metros = f; } });
      if (k < 0) return { nota: null, sigue: null, metros: 0, canta: null };
      const nota = notas[k], sigue = notas[(k + 1) % notas.length], cerca = sigue !== nota && nota.hasta > 0 && nota.hasta < 75 ? sigue : null;
      let canta = null;
      if (nota !== dicha) { if (nota !== unida) { canta = { texto: frase(nota, cerca), voz: frase(nota, cerca, true) }; unida = cerca; } dicha = nota; }
      return { nota, sigue: cerca, metros: Math.max(0, Math.round(metros)), canta };
    },
  };
}
