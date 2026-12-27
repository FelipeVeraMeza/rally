// El conductor: convierte teclas o mando en volante, pedales y cambios.
// Con ayudas, una tecla se comporta como un pie y unas manos humanas. Sin ayudas, pasa directo.
import { limitar, mezclar, suave } from './util.js';

const GRADO = Math.PI / 180, VUELTA = 0.16; // segundos en soltar el volante con una tecla
// Dos formas de manejar. adherencia: agarre respecto de un auto real; entrada: segundos en llevar el volante al tope con una tecla;
// curva: exponente de esa entrada (suave al principio, para que un toque corrija poco); giro: tope en rad/s; pide: cuanto del agarre usa;
// apuro: reaccion de la ayuda; angulo: maximo de las ruedas en grados; manos: rapidez en grados/s; cede: gas que suelta en curva cerrada.
export const MANEJO = {
  real: { adherencia: 1, entrada: 0.35, curva: 1.6, giro: 1.5, pide: 1.15, apuro: 0.4, angulo: 12, manos: 130, cede: 0.7 },
  agil: { adherencia: 1.6, entrada: 0.27, curva: 2, giro: 1.7, pide: 1.25, apuro: 0.6, angulo: 15, manos: 220, cede: 0.15 },
};
const LENTO = 7; // m/s: mas despacio se deja patinar, para poder partir con las ruedas dobladas
export const OPCIONES = { ayudas: true, automatico: true };
// Cada ayuda se puede fijar por separado; si no se indica, sigue al ajuste general.
export const AYUDAS = ['frenos', 'traccion', 'volante', 'largada'];

export function crearConductor(auto) {
  const c = { gas: 0, freno: 0, mano: 0, direccion: 0, embrague: 0, largada: false, retenido: false };
  const F = auto.ficha, RPM = 60 / (2 * Math.PI);
  let espera = 0, tecla = 0;
  const hacia = (v, meta, sube, baja, dt) => v + limitar(meta - v, -dt / baja, dt / sube);

  // Ayuda de volante: la orden pide cuanto debe girar el auto. No pasa lo que el suelo aguanta y corrige antes del trompo.
  // Valores elegidos con pruebas/persona.js, que maneja con teclas o palanca y reacciona con atraso.
  function estable(giro, v, derrape, libre, frente, Z) {
    let mu = 0, util = 0; for (const r of [auto.ruedas[0], auto.ruedas[1]]) { mu += (r.toca ? r.mu : 0.6) / 2; util += (r.toca ? r.util : 1) / 2; }
    const largo = auto.ruedas[0].z - auto.ruedas[2].z, u = GRADO * limitar(util, 0.45, 1), maximo = Z.angulo * u; // en asfalto el agarre maximo llega con menos angulo
    const pedido = -giro * Math.min(Z.giro, (mu * 9.81 * Z.pide) / Math.max(v, 1), (Math.abs(v) * Math.tan(F.direccion)) / largo), exceso = Math.sign(derrape) * Math.max(0, Math.abs(derrape) - 9 * u);
    // Con poco derrape las ruedas apuntan derecho y calman el giro; con mucho, contravolantean.
    return frente * suave(5 * u, 14 * u, Math.abs(derrape)) + Math.atan((pedido * largo) / Math.max(Math.abs(v), 0.6)) + limitar((pedido - exceso * 3.5 - auto.giro) * Z.apuro - giro * 0.4 * maximo, -maximo, maximo) * libre;
  }

  // ent: { gas, freno: 0..1, giro: -1..1 (+ derecha), mano: bool,
  //   digital: el giro viene de una tecla, todo o nada; deriva: lo pide el piloto automatico, que ya dosifica solo }
  function decidir(ent, op, dt) {
    const v = auto.adelante, derrape = auto.rapidez > 4 && v > 0 ? Math.atan2(auto.lateral, v) : 0; // + = la cola se va a la derecha
    const ayuda = (k) => op[k] ?? op.ayudas, sens = op.sensibilidad ?? 1;
    const Z = MANEJO[op.manejo] ?? MANEJO.real; let gas = ent.gas, freno = ent.freno;
    c.largada = op.largada ?? false; auto.embragueManual = !!op.embrague && !op.automatico; c.embrague = hacia(c.embrague, ent.embrague ?? 0, 0.08, 0.22, dt);
    espera = Math.max(0, espera - dt);
    if (op.automatico) {
      // Reversa: detenido y pidiendo freno. Vuelve a primera al acelerar.
      if (auto.marcha > 0 && v < 0.5 && freno > 0.1 && !gas && !c.retenido) auto.cambiar(-1);
      else if (auto.marcha < 0 && gas > 0.1 && v > -1) auto.cambiar(1);
      if (auto.marcha < 0) [gas, freno] = [v > 1 ? 0 : freno, v > 1 ? 1 : gas];
      else if (espera === 0 && auto.enSuelo && auto.marcha > 0) {
        const vueltas = (m) => (Math.abs(v) / F.radio) * auto.relacion(m) * RPM;
        if (auto.marcha < 5 && gas > 0.2 && vueltas(auto.marcha) > 6500) { if (auto.cambiar(auto.marcha + 1)) espera = 0.35; }
        else if (auto.marcha > 1 && vueltas(auto.marcha - 1) < 5600) { if (auto.cambiar(auto.marcha - 1)) espera = 0.18; }
      }
    }
    if (op.ayudas || ayuda('frenos') || ayuda('traccion')) {
      // Pie fino: suelta un poco si las ruedas patinan o se bloquean mas de lo util.
      let gira = 0, bloquea = 0;
      for (const r of auto.ruedas) if (r.toca) { gira = Math.max(gira, (r.desliz / r.util) * Math.sign(auto.relacion() || 1) * (ent.deriva ? 1 : Math.min(1, Math.abs(r.w) * F.radio / LENTO))); if (r.eje === 0) bloquea = Math.max(bloquea, (-r.desliz / r.util) * Math.sign(v || 1)); }
      // El piloto automatico ya cuida el derrape: a el solo se le corta el exceso.
      if (ayuda('traccion') && Math.abs(v) > (ent.deriva ? 3 : 1)) gas *= ent.deriva ? 1 - 0.55 * suave(0.3, 0.65, gira) : (1 - 0.85 * suave(0.14, 0.36, gira)) * (1 - Z.cede * suave(0.35, 1, Math.abs(ent.digital ? tecla : ent.giro)) * suave(6, 12, v)) * (1 - 0.6 * suave(10 * GRADO, 24 * GRADO, Math.abs(derrape)));
      if (ayuda('frenos') && Math.abs(v) > 3) freno *= 1 - 0.85 * (ent.deriva ? suave(0.16, 0.42, bloquea) : suave(0.1, 0.3, bloquea));
      c.gas = hacia(c.gas, gas, 0.16, 0.07, dt); c.freno = hacia(c.freno, freno, 0.12, 0.06, dt);
    } else { c.gas = hacia(c.gas, gas, 0.05, 0.05, dt); c.freno = hacia(c.freno, freno, 0.05, 0.05, dt); }
    c.mano = hacia(c.mano, Number(ent.mano), 0.08, 0.08, dt);

    // Una tecla no se puede dosificar: el volante entra de a poco y vuelve mas rapido, como unas manos reales.
    if (ent.digital) { const vuelve = !ent.giro || ent.giro * tecla < 0; tecla = hacia(tecla, ent.giro, vuelve ? VUELTA : Z.entrada, vuelve ? VUELTA : Z.entrada, dt); } else tecla = ent.giro;
    const giro = Math.sign(tecla) * Math.abs(tecla) ** ((ent.digital ? Z.curva : 1) / sens);
    let meta = -giro * F.direccion * (ent.digital ? mezclar(1, 0.3, suave(4, 24, Math.abs(v))) : 1);
    if (ayuda('volante')) {
      // Suelto, las ruedas delanteras se alinean solas con el movimiento (avance del pivote): eso produce el contravolante.
      const libre = suave(2, 7, auto.rapidez) * suave(-1, 1.5, v), frente = Math.atan2(-auto.lateral + auto.giro * auto.ruedas[0].z, Math.max(v, 1)) * libre;
      if (ent.deriva || c.mano > 0.3) meta = frente - giro * mezclar(F.direccion, 13 * GRADO, suave(3, 15, Math.abs(v)));
      else meta = estable(giro, v, derrape, libre, frente, Z);
    }
    const mano = (ayuda('volante') && !ent.deriva ? Z.manos : ayuda('volante') ? 130 : 95) * GRADO * sens; // rapidez de manos, en la rueda
    c.direccion = limitar(c.direccion + limitar((meta - c.direccion) * Math.min(1, dt * 16), -mano * dt, mano * dt), -F.direccion, F.direccion);
    return c;
  }

  return {
    control: c,
    soltar() { c.gas = c.freno = c.mano = c.direccion = c.embrague = 0; espera = tecla = 0; },
    // Avanza el auto dt segundos decidiendo 250 veces por segundo, igual a cualquier velocidad de pantalla.
    conducir(ent, op, dt, obstaculos = null, retenido = false) {
      if (!(dt > 0)) return;
      auto.golpe = auto.caida = 0; c.retenido = retenido;
      const n = Math.max(1, Math.ceil(dt * 250 - 1e-6));
      for (let i = 0; i < n; i++) auto.avanzar(decidir(ent, op, dt / n), dt / n, obstaculos);
    },
  };
}
