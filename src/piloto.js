// Piloto automatico: maneja con los mismos mandos que el jugador. Se usa en la portada y en las pruebas.
import { angulo, limitar } from './util.js';

export function pilotar(auto, pista, ritmo = 1) {
  const firme = (pista.agarre(auto.indice) / 0.8) * auto.adherencia; // agarre relativo al ripio seco
  const v = Math.max(auto.adelante, 0), meta = pista.mod(auto.indice + Math.round(6 + v * 0.5));
  const dx = pista.x[meta] - auto.x, dz = pista.z[meta] - auto.z, dist = Math.hypot(dx, dz);
  // Curvatura que lleva al punto objetivo, comparada con la que ya trae el auto.
  const rumbo = v > 3 ? Math.atan2(auto.vx, auto.vz) : auto.yaw;
  const pedida = (2 * Math.sin(angulo(Math.atan2(dx, dz) - rumbo))) / Math.max(dist, 4);
  // Pide deriva segun la fuerza lateral necesaria y corrige si el auto rota de mas o de menos.
  const orden = (pedida * Math.max(v, 5) ** 2) / (8.5 * firme) + (pedida * v - auto.giro) * 0.3;
  let limite = 50;
  for (let k = 0; k < 120; k += 3) {
    const i = pista.mod(auto.indice + k), cresta = Math.max(0, pista.cresta[i]);
    const curva = Math.max(Math.abs(pista.curvatura[i]) + 0.55 * cresta * auto.adherencia, 0.0025);
    limite = Math.min(limite, Math.sqrt((5.4 * ritmo * firme * Math.min(1, ((pista.agarre(i) / 0.8) * auto.adherencia) / firme)) / curva + 2 * 4.6 * ritmo * firme * Math.max(0, k - 4)));
  }
  return {
    giro: limitar(-orden, -1, 1),
    gas: v < limite ? limitar((limite - v) * 0.6, 0.15, 1) : 0,
    freno: v > limite + 0.7 ? limitar((v - limite) / 4, 0.1, 1) : 0,
    mano: false, deriva: true,
  };
}
