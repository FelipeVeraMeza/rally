// Una persona al volante: mira adelante, reacciona con atraso y con teclado solo tiene todo o nada.
// El piloto automatico dosifica demasiado bien y no sirve para saber si el auto se deja manejar.
const angulo = (a) => Math.atan2(Math.sin(a), Math.cos(a)), GRADOS = 180 / Math.PI;

export function crearPersona(pista, { ritmo = 0.75, palanca = false, atraso = 0.2 } = {}) {
  const memoria = []; let tecla = 0, desde = 0, t = 0;
  return (a, dt) => {
    t += dt; memoria.push({ x: a.x, z: a.z, vx: a.vx, vz: a.vz, yaw: a.yaw, giro: a.giro, v: a.adelante, i: a.indice }); if (memoria.length > Math.round(atraso / dt)) memoria.shift();
    const m = memoria[0], v = Math.max(m.v, 0), j = pista.mod(m.i + Math.round(8 + v * 0.75)), va = Math.atan2(m.vx, m.vz), rumbo = v > 4 ? va + angulo(m.yaw - va) * 0.5 : m.yaw;
    // Error en grados, descontando lo que el auto ya esta girando
    const e = angulo(Math.atan2(pista.x[j] - m.x, pista.z[j] - m.z) - rumbo) * GRADOS - m.giro * GRADOS * 0.22;
    const quiere = Math.abs(e) > (tecla ? 1.5 : 3.5) ? -Math.sign(e) : 0; if (quiere !== tecla && t - desde > 0.08) { tecla = quiere; desde = t; }
    let limite = 60; for (let k = 0; k < 110; k += 4) { const q = pista.mod(m.i + k), f = (pista.agarre(q) / 0.8) * ritmo; limite = Math.min(limite, Math.sqrt((5.4 * f) / Math.max(Math.abs(pista.curvatura[q]) + 0.55 * Math.max(0, pista.cresta[q]), 0.0025) + 7.5 * ritmo * Math.max(0, k - 6))); }
    return { gas: v < limite ? 1 : 0, freno: v > limite + 1.5 ? 1 : 0, giro: palanca ? Math.max(-1, Math.min(1, -e / 14)) : tecla, mano: false, digital: !palanca };
  };
}

// Maneja una sesion y cuenta lo que importa: tiempo fuera del camino, trompos y velocidad.
export function manejar(sesion, ajustes, persona, segundos) {
  const a = sesion.auto, r = { fuera: 0, trompos: 0, metros: 0, segundos: 0 }; let girado = false; sesion.largar();
  for (let i = 0; i < 60 * (segundos + 3); i++) {
    sesion.avanzar(1 / 60, persona(a, 1 / 60), ajustes); if (sesion.carrera.estado === 'meta') break; if (sesion.carrera.estado !== 'corriendo') continue;
    const v = Math.hypot(a.vx, a.vz), derrape = v > 3 ? Math.abs(angulo(a.yaw - Math.atan2(a.vx, a.vz))) * GRADOS : 0; r.segundos += 1 / 60; r.metros += Math.max(0, a.adelante) / 60;
    if (derrape > 60 && !girado) { r.trompos++; girado = true; } if (derrape < 20) girado = false; if (Math.abs(sesion.pista.lejania(a.x, a.z)) > sesion.pista.mitad) r.fuera += 1 / 60;
  }
  return { ...r, fuera: r.fuera / r.segundos, media: (r.metros / r.segundos) * 3.6 };
}
