// Ficha tecnica del auto: un Rally2 generico con preparacion de ripio.
// [dato] = publicado por fabricantes o la FIA. [est] = estimacion razonable, sin medicion publica.
// Unidades SI: kg, m, N, Nm, s.
export const FICHA = {
  masa: 1420,             // 1230 minimo [dato] + tripulacion y combustible [est]
  masaRueda: 36,          // masa no suspendida por rueda [est]
  entreEjes: 2.56,        // [dato]
  trocha: 1.62,           // [est] ancho total 1.82 [dato] menos el neumatico
  pesoDelante: 0.55,      // [est]
  alturaCG: 0.5,          // [est]
  inercia: { cabeceo: 1650, guinada: 1780, alabeo: 460 }, // kg m2 [est]
  radio: 0.325,           // 205/65 R15 de ripio
  inerciaRueda: 1.1,      // kg m2 [est]

  suspension: {           // en la rueda; recorridos desde la posicion estatica [est]
    resorte: [36000, 31000], compresion: [2500, 2200], extension: [4300, 3800], barra: [11000, 8000],
    subida: 0.15, bajada: 0.12, tope: 0.1,
    neumatico: 230000, amortNeumatico: 450,
  },

  motor: {
    // rpm, Nm. 430 Nm y 214 kW maximos [dato]; la forma de la curva es [est] (brida de 32 mm).
    curva: [[0, 0], [1000, 120], [2000, 210], [2500, 300], [3000, 385], [3500, 422], [4000, 430], [4500, 426],
      [5000, 405], [5500, 371], [6000, 340], [6500, 307], [7000, 275], [7500, 240], [8200, 120]],
    inercia: 0.14, ralenti: 1700, corte: 7500, rendimiento: 0.87,
    turboSube: 0.22, turboBaja: 0.45, sinTurbo: 0.42,
  },
  caja: { relaciones: [13.1, 10.0, 7.8, 6.1, 4.75], reversa: -12.5, tiempoCambio: 0.07 }, // 5 marchas [dato], relaciones totales [est]
  embrague: 850,
  // Sin diferencial central; dos autoblocantes mecanicos [dato]. Calibracion [est].
  autoblocante: { precarga: [40, 80], bloqueo: [0.25, 0.42] },
  frenos: { total: 6400, delante: 0.58, mano: 3200 }, // Nm [est]
  direccion: 34 * Math.PI / 180, // angulo maximo de las ruedas [est]
  aero: { arrastre: 0.95, cargaDelante: 0.32, cargaDetras: 0.55 }, // Cd*A y Cl*A en m2 [est]

  // Neumatico en superficie suelta. El agarre crece con el deslizamiento y se aplana, sin pico marcado.
  neumatico: { derivaRef: 0.2, deslizRef: 0.16, relajX: 0.2, relajY: 0.35, sensCarga: 0.08, arado: 0.08 },
};
