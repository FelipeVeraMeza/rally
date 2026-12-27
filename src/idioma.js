// Textos en español e ingles. En el codigo se escribe el texto en español: t('Largar'). La traduccion sale de ingles.js.
import { INGLES } from './ingles.js';

let actual = 'es';
export const IDIOMAS = { es: 'Español', en: 'English' };
export function elegirIdioma(pedido = 'auto', navegador = globalThis.navigator?.language ?? 'es') { actual = pedido === 'es' || pedido === 'en' ? pedido : /^es/i.test(navegador) ? 'es' : 'en'; return actual; }
export const idioma = () => actual;
export function t(texto, datos = null) {
  let r = actual === 'en' ? INGLES[texto] ?? texto : texto;
  if (datos) for (const k in datos) r = r.replaceAll(`{${k}}`, datos[k]);
  return String(r);
}
