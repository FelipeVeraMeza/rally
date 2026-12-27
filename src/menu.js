// Arma pantallas de menu a partir de una lista simple y las recorre con teclado, mando o mouse.
import { t } from './idioma.js';

const nodo = (etiqueta, props = {}, ...hijos) => { const e = document.createElement(etiqueta); for (const [k, v] of Object.entries(props)) if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...hijos.flat().filter((h) => h != null)); return e; };
export { nodo };

export function crearMenu(panel) {
  let actual = null, idFila = 0;
  const enfocables = () => [...panel.querySelectorAll('button, input, select, textarea')].filter((b) => !b.disabled && b.offsetParent);

  function fila(i) {
    if (i.grupo) return nodo('h2', {}, i.grupo);
    if (i.texto) return nodo('p', { className: i.suave ? 'suave' : '' }, i.texto);
    if (i.nodo) return i.nodo;
    if (i.boton) { const b = nodo('button', { type: 'button', className: i.principal ? 'principal' : 'simple', disabled: !!i.apagado }, i.boton, i.nota ? nodo('small', {}, i.nota) : null); b.addEventListener('click', () => i.fn?.()); if (i.clave) b.dataset.clave = i.clave; return b; }
    if (i.botones) return nodo('div', { className: 'botones' }, i.botones.map(fila));
    if (i.tabla) return nodo('table', {}, i.cabeza ? nodo('thead', {}, nodo('tr', {}, i.cabeza.map((c) => nodo('th', { scope: 'col' }, c)))) : null, nodo('tbody', {}, i.tabla.map((f) => nodo('tr', { className: f.clase ?? '' }, (f.celdas ?? f).map((c) => nodo('td', {}, c))))));
    if (i.lista) return nodo('dl', {}, i.lista.map(([a, b]) => nodo('div', {}, nodo('dt', {}, a), nodo('dd', {}, b))));
    const id = `campo${++idFila}`, rotulo = nodo('label', { htmlFor: id }, i.opcion ?? i.rango ?? i.campo ?? i.area);
    if (i.opcion) {
      // Lista de valores: clic o Entrar pasa al siguiente; izquierda y derecha recorren.
      const o = i.opciones, b = nodo('button', { type: 'button', className: 'cambia', id }), pinta = () => { const v = o.find((x) => x[0] === i.valor) ?? o[0]; b.replaceChildren(...(o.length < 2 ? [v[1]] : [nodo('span', { ariaHidden: 'true' }, '‹'), nodo('span', { className: 'valor' }, v[1]), nodo('span', { ariaHidden: 'true' }, '›')])); b.setAttribute('aria-label', `${i.opcion}: ${v[1]}`); };
      const mover = (d) => { const k = o.findIndex((x) => x[0] === i.valor); i.valor = o[(k + d + o.length) % o.length][0]; pinta(); i.fn(i.valor); };
      b.addEventListener('click', (e) => mover(e.detail && e.offsetX < b.offsetWidth * 0.3 ? -1 : 1)); if (o.length > 1) b.mover = mover; b.dataset.clave = i.clave ?? i.opcion; b.disabled = !!i.apagado; pinta(); return nodo('div', { className: 'fila' }, rotulo, b);
    }
    if (i.rango) { const r = nodo('input', { type: 'range', id, min: i.min, max: i.max, step: i.paso, value: i.valor }), s = nodo('output', { htmlFor: id }, i.ver(i.valor)); const cambia = () => { s.textContent = i.ver(+r.value); r.setAttribute('aria-valuetext', s.textContent); i.fn(+r.value); }; r.addEventListener('input', cambia); r.mover = (d) => { r.value = +r.value + d * i.paso; cambia(); }; r.setAttribute('aria-valuetext', s.textContent); r.dataset.clave = i.clave ?? i.rango; return nodo('div', { className: 'fila' }, rotulo, nodo('span', { className: 'rango' }, r, s)); }
    if (i.campo) { const c = nodo('input', { type: 'text', id, value: i.valor, maxLength: i.maximo ?? 24, autocomplete: 'off', spellcheck: false }); c.addEventListener('change', () => i.fn(c.value)); c.dataset.clave = i.campo; return nodo('div', { className: 'fila' }, rotulo, c); }
    if (i.area) { const c = nodo('textarea', { id, value: i.valor ?? '', rows: 3, readOnly: !!i.solo, spellcheck: false }); i.usar?.(c); return nodo('div', { className: 'bloque' }, rotulo, c); }
    return null;
  }

  const m = {
    // p: { titulo, texto, items, volver, ancho, foco }
    mostrar(p) {
      const clave = actual?.id === p.id ? document.activeElement?.dataset?.clave ?? enfocables().indexOf(document.activeElement) : null, arriba = actual?.id === p.id ? panel.scrollTop : 0; actual = p;
      panel.className = p.ancho ? 'ancho' : ''; panel.replaceChildren(nodo('h1', { id: 'titulo', className: p.titulo.length > 9 ? 'largo' : '' }, p.titulo), ...(p.texto ? [nodo('p', { id: 'texto' }, p.texto)] : []), ...p.items.filter(Boolean).map(fila), ...(p.volver ? [nodo('div', { className: 'pie' }, fila({ boton: p.rotuloVolver ?? t('Volver'), fn: () => p.volver(), clave: 'volver' }))] : []));
      panel.scrollTop = arriba; const l = enfocables(), igual = typeof clave === 'string' ? l.find((e) => e.dataset.clave === clave) : l[clave]; (igual ?? (p.foco ? l.find((e) => e.dataset.clave === p.foco) : null) ?? l[0])?.focus({ preventScroll: !igual || !!arriba });
    },
    // Reemplaza solo el texto de arriba, por ejemplo mientras se dibuja un tramo.
    decir(texto) { const e = panel.querySelector('#texto'); if (e) e.textContent = texto; },
    get id() { return actual?.id; }, refrescar() { if (actual?.otra) actual.otra(); },
    mover(que) {
      const l = enfocables(), a = document.activeElement, i = l.indexOf(a);
      if (que === 'izquierda' || que === 'derecha') { const d = que === 'derecha' ? 1 : -1; if (a?.mover) { a.mover(d); return; } if (a?.closest('.botones')) l[(i + d + l.length) % l.length].focus(); return; }
      l[(i + (que === 'abajo' ? 1 : -1) + l.length) % l.length]?.focus();
    },
    aceptar() { const a = document.activeElement; if (panel.contains(a) && a.click && a.tagName === 'BUTTON') a.click(); else enfocables()[0]?.focus(); },
    volver() { if (actual?.volver) { actual.volver(); return true; } return false; },
  };
  // Las flechas del teclado recorren igual que la cruceta
  panel.addEventListener('keydown', (e) => {
    const k = { ArrowUp: 'arriba', ArrowDown: 'abajo', ArrowLeft: 'izquierda', ArrowRight: 'derecha' }[e.code], tipo = e.target.tagName; if (!k || tipo === 'TEXTAREA') return;
    if (tipo === 'INPUT' && (k === 'izquierda' || k === 'derecha')) return; e.preventDefault(); m.mover(k);
  });
  return m;
}
