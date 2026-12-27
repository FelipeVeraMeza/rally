// Ficha tecnica del auto: un Rally2 generico con preparacion de ripio.
// [dato] = publicado por fabricantes o la FIA. [est] = estimacion razonable, sin medicion publica.
// Unidades SI: kg, m, N, Nm, s.
export const FICHA = {
  combustible: 26,        // kg al partir (35 litros), incluidos en la masa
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
    subida: 0.15, bajada: 0.12, tope: 0.1, anti: 0.12, // anti: parte del cabeceo que evita la geometria
    neumatico: 230000, amortNeumatico: 450,
  },

  motor: {
    // rpm, Nm. 430 Nm y 214 kW maximos [dato]; la forma de la curva es [est] (brida de 32 mm).
    curva: [[0, 0], [1000, 120], [2000, 210], [2500, 300], [3000, 385], [3500, 422], [4000, 430], [4500, 426],
      [5000, 405], [5500, 371], [6000, 340], [6500, 307], [7000, 275], [7500, 240], [8200, 120]],
    inercia: 0.14, ralenti: 1700, corte: 7500, rendimiento: 0.87,
    turboSube: 0.22, mapa: 'normal', sinTurbo: 0.42,
  },
  caja: { relaciones: [13.1, 10.0, 7.8, 6.1, 4.75], reversa: -12.5, tiempoCambio: 0.07 }, // 5 marchas [dato], relaciones totales [est]
  embrague: 850,
  // Sin diferencial central; dos autoblocantes mecanicos [dato]. Calibracion [est].
  autoblocante: { precarga: [40, 80], bloqueo: [0.25, 0.42] },
  frenos: { total: 6400, delante: 0.58, mano: 3200 }, // Nm [est]
  direccion: 34 * Math.PI / 180, // angulo maximo de las ruedas [est]
  aero: { arrastre: 0.95, cargaDelante: 0.32, cargaDetras: 0.55 }, // Cd*A y Cl*A en m2 [est]

  // Neumatico en superficie suelta. El agarre crece con el deslizamiento y se aplana, sin pico marcado.
  neumatico: { derivaRef: 0.2, deslizRef: 0.16, relajX: 0.2, relajY: 0.35, sensCarga: 0.08, arado: 0.08,
    derivaAsf: 0.13, deslizAsf: 0.1, // en asfalto el maximo llega antes
    presion: 2, caida: -Math.PI / 180, convergencia: 0, compuesto: 'medio' }, // bar, rad
};

// --- Ajustes del auto que elige el jugador. Cada uno: [minimo, maximo, paso, inicial].
export const RANGOS = {
  altura: [-30, 40, 10, 0], resortes: [-3, 3, 1, 0], amortiguadores: [-3, 3, 1, 0], barras: [-3, 3, 1, 0], reparto: [50, 70, 2, 58],
  relaciones: [-2, 2, 1, 0], bloqueo: [-3, 3, 1, 0], presion: [1.6, 2.6, 0.1, 2], caida: [-3, 0, 0.5, -1], convergencia: [-2, 2, 0.5, 0],
};
export const COMPUESTOS = {
  blando: { mu: 1.05, desgaste: 1.8, minimo: 35, maximo: 88 }, medio: { mu: 1, desgaste: 1, minimo: 40, maximo: 108 }, duro: { mu: 0.96, desgaste: 0.55, minimo: 52, maximo: 130 },
};
export const MAPAS = {
  ahorro: { par: 0.9, cae: 0.3, consumo: 0.85, calor: 0.85 }, normal: { par: 1, cae: 0.45, consumo: 1, calor: 1 }, ataque: { par: 1.03, cae: 3, consumo: 1.25, calor: 1.3 },
};
export const AJUSTE_BASE = { ...Object.fromEntries(Object.entries(RANGOS).map(([k, r]) => [k, r[3]])), compuesto: 'medio', mapa: 'normal' };

// Descarta valores ajenos o fuera de rango: un ajuste guardado dañado nunca rompe el auto.
export function validarAjuste(a) {
  const r = { ...AJUSTE_BASE };
  for (const [k, [min, max]] of Object.entries(RANGOS)) if (Number.isFinite(a?.[k])) r[k] = Math.min(max, Math.max(min, a[k]));
  if (Object.hasOwn(COMPUESTOS, a?.compuesto ?? '')) r.compuesto = a.compuesto;
  if (Object.hasOwn(MAPAS, a?.mapa ?? '')) r.mapa = a.mapa;
  return r;
}

export function crearFicha(ajuste) {
  const a = validarAjuste(ajuste), f = structuredClone(FICHA), S = f.suspension, x = (v, p) => 1 + v * p;
  f.alturaCG += a.altura / 1000; S.bajada -= a.altura / 1000; S.subida += a.altura / 1000; S.tope += a.altura / 1000;
  S.resorte = S.resorte.map((k) => k * x(a.resortes, 0.08)); S.barra = S.barra.map((k) => k * x(a.barras, 0.2));
  S.compresion = S.compresion.map((k) => k * x(a.amortiguadores, 0.1)); S.extension = S.extension.map((k) => k * x(a.amortiguadores, 0.1));
  f.frenos.delante = a.reparto / 100; f.caja.relaciones = f.caja.relaciones.map((k) => k * x(-a.relaciones, 0.05));
  f.autoblocante = { precarga: f.autoblocante.precarga.map((k) => k * x(a.bloqueo, 0.2)), bloqueo: f.autoblocante.bloqueo.map((k) => k * x(a.bloqueo, 0.2)) };
  Object.assign(f.neumatico, { presion: a.presion, caida: (a.caida * Math.PI) / 180, convergencia: (a.convergencia * Math.PI) / 180, compuesto: a.compuesto }); f.motor.mapa = a.mapa;
  return f;
}
