// Que se siente en las manos: motor grave para golpes, motor agudo para ripio, derrape y corte.
import { limitar } from './util.js';

export function crearVibracion() {
  let impacto = 0;
  return (auto, dt) => {
    impacto = Math.max(impacto * Math.exp(-8 * dt), limitar(auto.golpe / 10, 0, 1), auto.caida > 1 ? limitar(auto.caida / 5, 0, 1) : 0);
    let roce = 0, piso = 0;
    for (const r of auto.ruedas) if (r.toca) { roce += limitar((r.patina - 0.8) / 9, 0, 1) / 4; piso += 0.25; }
    const andar = limitar(auto.rapidez / 40, 0, 1) * piso;
    return {
      fuerte: limitar(impacto + (auto.enRuta ? 0 : 0.3 * andar), 0, 1),
      debil: limitar(0.12 * andar + 0.6 * roce + (auto.enRuta ? 0 : 0.2 * andar) + (auto.motor.cortado ? 0.15 : 0), 0, 1),
    };
  };
}
