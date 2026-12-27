// Piloto automatico: maneja en la portada y en las pruebas.
import { angulo, limitar } from './util.js';

export function pilotar(auto, pista, ritmo = 1) {
  const v = Math.max(auto.adelante, 0);
  const meta = pista.mod(auto.indice + Math.round(7 + v * 0.42));
  const rumbo = Math.atan2(pista.x[meta] - auto.x, pista.z[meta] - auto.z);
  const error = angulo(rumbo - auto.yaw);
  let limite = 46;
  for (let k = 0; k < 75; k += 3) {
    const curva = Math.abs(pista.curvatura[pista.mod(auto.indice + k)]);
    const enCurva = Math.sqrt(12.5 / Math.max(curva, 0.004));
    limite = Math.min(limite, Math.sqrt(enCurva ** 2 + 2 * 11 * k));
  }
  limite *= ritmo;
  return {
    giro: limitar(-error * 2.6, -1, 1),
    gas: v < limite ? 1 : 0,
    freno: v > limite + 1.5 ? limitar((v - limite) / 5, 0.2, 1) : 0,
    mano: false,
  };
}
