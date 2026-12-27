// Botones en pantalla para telefono o tableta.
import { t } from './idioma.js';

export function crearTactil(caja, entrada, accion) {
  const D = [['izq', '‹', 'giro', -1], ['der', '›', 'giro', 1], ['mano', '✱', 'mano', 1], ['freno', '▼', 'freno', 1], ['gas', '▲', 'gas', 1]];
  for (const [id, dibujo, campo, v] of D) {
    const b = document.createElement('button'); b.type = 'button'; b.className = `t-${id}`; b.textContent = dibujo; b.setAttribute('aria-label', t({ izq: 'Izquierda', der: 'Derecha', mano: 'Freno de mano', freno: 'Frenar', gas: 'Acelerar' }[id])); b.tabIndex = -1;
    const fin = () => { if (campo !== 'giro' || entrada.tactil.giro === v) entrada.tactil[campo] = 0; b.classList.remove('activo'); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); entrada.tactil[campo] = v; b.classList.add('activo'); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, fin); b.addEventListener('contextmenu', (e) => e.preventDefault()); caja.append(b);
  }
  for (const [id, dibujo, nombre] of [['pausa', 'II', 'Pausa'], ['reaparecer', '↺', 'Volver al camino'], ['camara', '◉', 'Cámara']]) { const b = document.createElement('button'); b.type = 'button'; b.className = `t-${id}`; b.textContent = dibujo; b.setAttribute('aria-label', t(nombre)); b.tabIndex = -1; b.addEventListener('click', () => accion(id)); caja.append(b); }
  return { mostrar(modo) { caja.hidden = !(modo === 'siempre' || (modo === 'auto' && matchMedia('(pointer: coarse)').matches)); } };
}
