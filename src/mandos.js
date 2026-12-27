// El conductor: convierte teclas o mando en volante, pedales y cambios.
// Con ayudas, una tecla se comporta como un pie y unas manos humanas. Sin ayudas, pasa directo.
import { limitar, mezclar, suave } from './util.js';

const GRADO = Math.PI / 180;
export const OPCIONES = { ayudas: true, automatico: true };

export function crearConductor(auto) {
  const c = { gas: 0, freno: 0, mano: 0, direccion: 0, retenido: false };
  const F = auto.ficha, RPM = 60 / (2 * Math.PI);
  let espera = 0;
  const hacia = (v, meta, sube, baja, dt) => v + limitar(meta - v, -dt / baja, dt / sube);

  // ent: { gas, freno: 0..1, giro: -1..1 (+ derecha), mano: bool }
  function decidir(ent, op, dt) {
    const v = auto.adelante;
    let gas = ent.gas, freno = ent.freno;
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
    if (op.ayudas) {
      // Pie fino: suelta un poco si las ruedas patinan o se bloquean mas de lo util.
      let gira = 0, bloquea = 0;
      for (const r of auto.ruedas) if (r.toca) { gira = Math.max(gira, r.desliz * Math.sign(auto.relacion() || 1)); if (r.eje === 0) bloquea = Math.max(bloquea, -r.desliz * Math.sign(v || 1)); }
      if (Math.abs(v) > 3) { gas *= 1 - 0.55 * suave(0.3, 0.65, gira); freno *= 1 - 0.85 * suave(0.16, 0.42, bloquea); }
      c.gas = hacia(c.gas, gas, 0.16, 0.07, dt); c.freno = hacia(c.freno, freno, 0.12, 0.06, dt);
    } else { c.gas = hacia(c.gas, gas, 0.05, 0.05, dt); c.freno = hacia(c.freno, freno, 0.05, 0.05, dt); }
    c.mano = hacia(c.mano, ent.mano ? 1 : 0, 0.08, 0.08, dt);

    // Volante. Suelto, las ruedas delanteras se alinean solas con el movimiento (avance del pivote):
    // eso produce el contravolante. La tecla pide un angulo de deriva sobre esa direccion.
    let meta = -ent.giro * F.direccion;
    if (op.ayudas) {
      const libre = suave(2, 7, auto.rapidez) * suave(-1, 1.5, v), frente = Math.atan2(-auto.lateral + auto.giro * auto.ruedas[0].z, Math.max(v, 1));
      meta = frente * libre - ent.giro * mezclar(F.direccion, 13 * GRADO, suave(3, 15, Math.abs(v)));
    }
    const mano = (op.ayudas ? 130 : 95) * GRADO; // rapidez de manos, en la rueda
    c.direccion = limitar(c.direccion + limitar((meta - c.direccion) * Math.min(1, dt * 16), -mano * dt, mano * dt), -F.direccion, F.direccion);
    return c;
  }

  return {
    control: c,
    soltar() { c.gas = c.freno = c.mano = c.direccion = 0; espera = 0; },
    // Avanza el auto dt segundos decidiendo 250 veces por segundo, igual a cualquier velocidad de pantalla.
    conducir(ent, op, dt, obstaculos = null, retenido = false) {
      if (!(dt > 0)) return;
      auto.golpe = auto.caida = 0; c.retenido = retenido;
      const n = Math.max(1, Math.ceil(dt * 250 - 1e-6));
      for (let i = 0; i < n; i++) auto.avanzar(decidir(ent, op, dt / n), dt / n, obstaculos);
    },
  };
}
