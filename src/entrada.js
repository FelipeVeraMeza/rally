// Teclado y mandos (PS5, PS4, Xbox, volantes). Se pueden usar a la vez; la pantalla muestra los del ultimo que se uso.
import { BOTONES, TECLAS } from './ajustes.js';
import { limitar } from './util.js';

const MANTENER = ['gas', 'freno', 'izq', 'der', 'mano', 'embrague', 'atras'];
// En los menus, la cruceta y los botones de siempre, aunque el jugador haya cambiado los de manejo.
const MENU = { 0: 'aceptar', 1: 'volver', 9: 'pausa', 12: 'arriba', 13: 'abajo', 14: 'izquierda', 15: 'derecha' };
const ESPERA_REINICIO = 600; // ms que hay que mantener el boton, para no reiniciar por accidente

const CRUZ = ['Cruceta ↑', 'Cruceta ↓', 'Cruceta ←', 'Cruceta →'], PS = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2'], XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT'];
export const NOMBRES = {
  teclado: { titulo: 'Teclado' },
  ps5: { titulo: 'Mando de PS5', botones: [...PS, 'Create', 'Options', 'L3', 'R3', ...CRUZ, 'PS', 'Panel táctil'] },
  ps4: { titulo: 'Mando de PS4', botones: [...PS, 'Share', 'Options', 'L3', 'R3', ...CRUZ, 'PS', 'Panel táctil'] },
  xbox: { titulo: 'Mando', botones: [...XB, 'View', 'Menu', 'L3', 'R3', ...CRUZ, 'Xbox'] },
  volante: { titulo: 'Volante', botones: [] },
};
const TECLA = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: 'Espacio', Escape: 'Esc', Backspace: 'Retroceso', Enter: 'Entrar', ShiftLeft: 'Shift', ShiftRight: 'Shift der.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl der.', Tab: 'Tab' };
export const nombreTecla = (c) => TECLA[c] ?? c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');

// Sony se identifica con el fabricante 054c. 0ce6 y 0df2 son DualSense y DualSense Edge.
export function tipoDeMando(id) {
  const t = id.toLowerCase();
  if (/dualsense|0ce6|0df2/.test(t)) return 'ps5';
  return /054c|dualshock/.test(t) ? 'ps4' : 'xbox';
}

export function leerMando(g, botones = BOTONES, zona = 0.1) {
  const x = g.axes[0] ?? 0, m = Math.abs(x), gatillo = (i) => limitar(((g.buttons[i]?.value ?? 0) - 0.03) / 0.94, 0, 1), boton = (a) => !!g.buttons[botones[a]]?.pressed;
  const palanca = limitar(((g.axes[3] ?? 0) - 0.18) / 0.75, 0, 1); // palanca derecha hacia atras: freno de mano gradual
  return { gas: gatillo(botones.gas), freno: gatillo(botones.freno), giro: m <= zona ? 0 : Math.sign(x) * Math.min(1, (m - zona) / (0.97 - zona)) ** 1.35, mano: boton('mano') || palanca || false, embrague: gatillo(botones.embrague), atras: boton('atras') };
}
// Volante con ejes calibrados por el jugador.
export function leerEjes(g, m) {
  const v = (k) => { const e = m[k]; return ((g.axes[e.eje] ?? 0) - e.desde) / (e.hasta - e.desde); };
  return { gas: limitar(v('gas'), 0, 1), freno: limitar(v('freno'), 0, 1), giro: limitar(v('giro'), -1, 1), mano: !!g.buttons[0]?.pressed, embrague: 0, atras: false };
}

export function crearEntrada({ manejando, accion, conexion = () => {}, ventana = globalThis, mandos = () => navigator.getGamepads?.() ?? [], ajustes = () => ({ teclas: TECLAS, botones: BOTONES, zona: 0.1, ejes: {} }), reloj = () => performance.now() }) {
  const teclas = new Set(), tactil = { gas: 0, freno: 0, giro: 0, mano: 0, atras: false }; let antes = {}, tipo = 'teclado', conectado = null, captura = null, reinicio = 0, repite = 0;
  const que = (code) => { const m = ajustes().teclas; for (const a in m) if (m[a].includes(code)) return a; return null; };
  ventana.addEventListener('keydown', (e) => {
    if (captura) { e.preventDefault(); e.stopImmediatePropagation?.(); if (!e.repeat) { const f = captura; captura = null; f({ tecla: e.code }); } return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const a = que(e.code); if (!a) return;
    tipo = 'teclado';
    if (MANTENER.includes(a)) { if (manejando()) { teclas.add(a); e.preventDefault(); } return; }
    if (e.repeat) return;
    if (a === 'reiniciar') { if (manejando()) reinicio = reloj(); return; }
    accion(a);
  });
  ventana.addEventListener('keyup', (e) => { const a = que(e.code); teclas.delete(a); if (a === 'reiniciar') reinicio = 0; });
  const buscar = () => { const l = [...mandos()].filter((g) => g?.connected); return l.find((g) => g.mapping === 'standard') ?? l.find((g) => ajustes().ejes[g.id]) ?? l[0] ?? null; };
  const sirve = (g) => g?.mapping === 'standard' || !!ajustes().ejes[g?.id];

  return {
    tactil,
    soltar() { teclas.clear(); reinicio = 0; Object.assign(tactil, { gas: 0, freno: 0, giro: 0, mano: 0, atras: false }); },
    tipo: () => tipo,
    nombre(a) {
      const c = ajustes(); if (tipo === 'teclado') return a === 'giro' ? `${nombreTecla(c.teclas.izq[0])} ${nombreTecla(c.teclas.der[0])}` : nombreTecla(c.teclas[a]?.[0] ?? '');
      return a === 'giro' ? (tipo === 'volante' ? 'Volante' : 'Palanca izq.') : NOMBRES[tipo].botones[c.botones[a]] ?? `Botón ${c.botones[a] + 1}`;
    },
    // La proxima tecla o boton se entrega a f en vez de usarse. f(null) si se cancela.
    capturar(f) { captura = f; }, cancelar() { const f = captura; captura = null; f?.(null); },
    crudo() { const g = buscar(); return g ? { id: g.id, estandar: g.mapping === 'standard', ejes: [...g.axes] } : null; },
    // Se llama en cada cuadro, tambien en pausa: si no, el mando no podria quitarla.
    sondear() {
      if (reinicio && reloj() - reinicio > ESPERA_REINICIO) { reinicio = 0; accion('reiniciar'); }
      const g = buscar();
      if (g?.id !== conectado) {
        const era = tipo; conectado = g?.id ?? null; antes = {};
        // Los botones que ya venian apretados no cuentan como pulsacion nueva.
        if (g) { tipo = g.mapping === 'standard' ? tipoDeMando(g.id) : 'volante'; g.buttons.forEach((b, i) => { antes[i] = b.pressed; }); conexion(true, NOMBRES[tipo].titulo, sirve(g)); }
        else { tipo = 'teclado'; conexion(false, NOMBRES[era].titulo, era !== 'teclado'); }
      }
      if (!sirve(g)) return;
      const estandar = g.mapping === 'standard', { botones } = ajustes();
      if (g.buttons.some((b) => b.pressed || b.value > 0.2) || (estandar && Math.abs(g.axes[0] ?? 0) > 0.35)) tipo = estandar ? tipoDeMando(g.id) : 'volante';
      g.buttons.forEach((b, i) => {
        const nuevo = b.pressed && !antes[i]; antes[i] = b.pressed;
        if (manejando() && i === botones.reiniciar) { if (nuevo) reinicio = reloj(); else if (!b.pressed && reinicio && !teclas.has('reiniciar')) reinicio = 0; }
        if (!nuevo) return;
        if (captura) { const f = captura; captura = null; f({ boton: i }); return; }
        if (!manejando() && MENU[i]) { accion(MENU[i]); return; }
        for (const a in botones) if (botones[a] === i && a !== 'reiniciar' && !['gas', 'freno', 'mano', 'embrague', 'atras'].includes(a)) accion(a);
      });
      // La palanca tambien recorre los menus
      const y = estandar ? g.axes[1] ?? 0 : 0, x = estandar ? g.axes[0] ?? 0 : 0;
      if (!manejando() && Math.max(Math.abs(x), Math.abs(y)) > 0.6) { if (reloj() > repite) { accion(Math.abs(y) >= Math.abs(x) ? (y > 0 ? 'abajo' : 'arriba') : x > 0 ? 'derecha' : 'izquierda'); repite = reloj() + (repite ? 180 : 380); } } else repite = 0;
    },
    leer() {
      const k = (a) => +teclas.has(a), r = { gas: Math.max(k('gas'), tactil.gas), freno: Math.max(k('freno'), tactil.freno), giro: k('der') - k('izq') || tactil.giro, mano: teclas.has('mano') || tactil.mano || false, embrague: k('embrague'), atras: teclas.has('atras') || tactil.atras, digital: true };
      const g = buscar(); if (!sirve(g)) return r;
      const c = ajustes(), m = g.mapping === 'standard' ? leerMando(g, c.botones, c.zona) : leerEjes(g, c.ejes[g.id]);
      return { gas: Math.max(r.gas, m.gas), freno: Math.max(r.freno, m.freno), giro: r.giro || m.giro, digital: !!r.giro || !m.giro, mano: r.mano || m.mano, embrague: Math.max(r.embrague, m.embrague), atras: r.atras || m.atras };
    },
    vibrar(fuerte, debil) {
      const a = buscar()?.vibrationActuator; if (!a?.playEffect) return;
      a.playEffect('dual-rumble', { startDelay: 0, duration: fuerte + debil > 0 ? 140 : 1, strongMagnitude: limitar(fuerte, 0, 1), weakMagnitude: limitar(debil, 0, 1) })?.catch?.(() => {});
    },
  };
}
