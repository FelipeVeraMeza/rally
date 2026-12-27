// Teclado y mandos (PS5, PS4, Xbox). Se pueden usar a la vez; la pantalla muestra los del ultimo que se uso.
import { limitar } from './util.js';

const MANTENER = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'freno', KeyS: 'freno', ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', Space: 'mano' };
const ACCION = { KeyE: 'subir', KeyQ: 'bajar', KeyR: 'reaparecer', KeyC: 'camara', KeyM: 'sonido', KeyT: 'telemetria', Escape: 'pausa', KeyP: 'pausa' };
// Numeros de boton de la distribucion estandar del navegador, igual en PlayStation y Xbox.
const BOTON = { 0: 'aceptar', 2: 'camara', 3: 'reaparecer', 4: 'bajar', 5: 'subir', 8: 'telemetria', 9: 'pausa', 12: 'arriba', 13: 'abajo', 14: 'arriba', 15: 'abajo' };
const ZONA = 0.1; // zona muerta de la palanca: los mandos usados no vuelven justo al centro

const PS = { gas: 'R2', freno: 'L2', giro: 'Palanca izq.', mano: '✕', subir: 'R1', bajar: 'L1', reaparecer: '△', camara: '□', sonido: 'Cruceta ↓', pausa: 'Options' };
export const NOMBRES = {
  teclado: { titulo: 'Teclado', gas: '↑', freno: '↓', giro: '← →', mano: 'Espacio', subir: 'E', bajar: 'Q', reaparecer: 'R', camara: 'C', telemetria: 'T', sonido: 'M', pausa: 'Esc' },
  ps5: { titulo: 'Mando de PS5', ...PS, telemetria: 'Create' },
  ps4: { titulo: 'Mando de PS4', ...PS, telemetria: 'Share' },
  xbox: { titulo: 'Mando', gas: 'RT', freno: 'LT', giro: 'Palanca izq.', mano: 'A', subir: 'RB', bajar: 'LB', reaparecer: 'Y', camara: 'X', telemetria: 'View', sonido: 'Cruceta ↓', pausa: 'Menu' },
};

// Sony se identifica con el fabricante 054c. 0ce6 y 0df2 son DualSense y DualSense Edge.
export function tipoDeMando(id) {
  const t = id.toLowerCase();
  if (/dualsense|0ce6|0df2/.test(t)) return 'ps5';
  return /054c|dualshock/.test(t) ? 'ps4' : 'xbox';
}

export function leerMando(g) {
  const x = g.axes[0] ?? 0, m = Math.abs(x), gatillo = (i) => limitar(((g.buttons[i]?.value ?? 0) - 0.03) / 0.94, 0, 1);
  return { gas: gatillo(7), freno: gatillo(6), giro: m < ZONA ? 0 : Math.sign(x) * Math.min(1, (m - ZONA) / (0.97 - ZONA)) ** 1.35, mano: !!g.buttons[0]?.pressed };
}

export function crearEntrada({ manejando, accion, conexion = () => {}, ventana = globalThis, mandos = () => navigator.getGamepads?.() ?? [] }) {
  const teclas = new Set(); let antes = {}, tipo = 'teclado', conectado = null;
  ventana.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (MANTENER[e.code] || ACCION[e.code]) tipo = 'teclado';
    if (MANTENER[e.code]) { if (manejando()) { teclas.add(MANTENER[e.code]); e.preventDefault(); } return; }
    if (!e.repeat && ACCION[e.code]) accion(ACCION[e.code]);
  });
  ventana.addEventListener('keyup', (e) => teclas.delete(MANTENER[e.code]));
  const buscar = () => { const l = [...mandos()].filter((g) => g?.connected); return l.find((g) => g.mapping === 'standard') ?? l[0] ?? null; };

  return {
    soltar() { teclas.clear(); },
    tipo: () => tipo,
    nombre: (que) => NOMBRES[tipo][que],
    // Se llama en cada cuadro, tambien en pausa: si no, el mando no podria quitarla.
    sondear() {
      const g = buscar();
      if (g?.id !== conectado) {
        const era = tipo; conectado = g?.id ?? null; antes = {};
        // Los botones que ya venian apretados no cuentan como pulsacion nueva.
        if (g) { tipo = tipoDeMando(g.id); g.buttons.forEach((b, i) => { antes[i] = b.pressed; }); conexion(true, NOMBRES[tipo].titulo, g.mapping === 'standard'); }
        else { tipo = 'teclado'; conexion(false, NOMBRES[era].titulo, era !== 'teclado'); }
      }
      if (!g || g.mapping !== 'standard') return;
      if (g.buttons.some((b) => b.pressed || b.value > 0.2) || Math.abs(g.axes[0] ?? 0) > 0.35) tipo = tipoDeMando(g.id);
      g.buttons.forEach((b, i) => { const nuevo = b.pressed && !antes[i]; antes[i] = b.pressed; if (nuevo && BOTON[i]) accion(BOTON[i]); });
    },
    leer() {
      const r = { gas: +teclas.has('gas'), freno: +teclas.has('freno'), giro: teclas.has('der') - teclas.has('izq'), mano: teclas.has('mano') };
      const g = buscar(); if (!g || g.mapping !== 'standard') return r;
      const m = leerMando(g); return { gas: Math.max(r.gas, m.gas), freno: Math.max(r.freno, m.freno), giro: r.giro || m.giro, mano: r.mano || m.mano };
    },
    vibrar(fuerte, debil) {
      const a = buscar()?.vibrationActuator; if (!a?.playEffect) return;
      a.playEffect('dual-rumble', { startDelay: 0, duration: fuerte + debil > 0 ? 140 : 1, strongMagnitude: limitar(fuerte, 0, 1), weakMagnitude: limitar(debil, 0, 1) })?.catch?.(() => {});
    },
  };
}
