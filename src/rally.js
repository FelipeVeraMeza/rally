// Rally por etapas: suma tiempos, reparte la asistencia y arma la clasificacion contra rivales simulados.
import { azar } from './util.js';

// Tiempo del piloto automatico en cada tramo seco, con el auto normal. De aqui salen las medallas y los rivales.
export const REFERENCIA = { quebrada: 120.8, costanera: 101.9, canelo: 136.3, nevada: 159, salar: 237.8, mixto: 125.7 };
const POR_CLIMA = { seco: 1, lluvia: 1.12, niebla: 1.04 };
const AGIL = 0.9; // con el manejo agil el mismo piloto demora menos
export const referencia = (tramo, clima = 'seco', largo = 0, manejo = 'real') => (REFERENCIA[tramo] ?? largo / 21.5) * (POR_CLIMA[clima] ?? 1) * (manejo === 'agil' ? AGIL : 1);
export const MEDALLAS = { oro: 0.93, plata: 1.02, bronce: 1.18 };
export function medalla(tiempo, base) { for (const [k, f] of Object.entries(MEDALLAS)) if (tiempo <= base * f) return k; return null; }

export const RALLIES = {
  corto: { nombre: 'Rally del Valle', etapas: ['quebrada', 'mixto', 'canelo'] },
  largo: { nombre: 'Gran Rally', etapas: ['quebrada', 'costanera', 'canelo', 'nevada', 'salar', 'mixto'] },
};
const RIVALES = [['A. Rivas', 0.93], ['T. Lagos', 0.965], ['N. Quiroz', 1], ['I. Prado', 1.03], ['S. Becerra', 1.07], ['L. Cano', 1.12], ['R. Montt', 1.19]];

// Minutos de asistencia que cuesta dejar cada pieza como nueva, segun cuanto daño tiene.
export const TRABAJOS = {
  direccion: { nombre: 'Dirección', minutos: 6 }, suspension: { nombre: 'Suspensión', minutos: 14 }, radiador: { nombre: 'Radiador', minutos: 8 }, motor: { nombre: 'Motor', minutos: 15 },
  caja: { nombre: 'Caja de cambios', minutos: 12 }, carroceria: { nombre: 'Carrocería', minutos: 5 }, neumaticos: { nombre: 'Neumáticos', minutos: 4 },
};
export const ASISTENCIA = 20, MULTA = 10; // minutos disponibles; segundos por minuto de exceso

export function estadoPieza(auto, k) {
  const D = auto.danio;
  if (k === 'suspension') return D.suspension.reduce((a, b) => a + b, 0) / 4;
  if (k === 'direccion') return Math.min(1, Math.abs(D.direccion) / 0.09);
  if (k === 'neumaticos') return Math.max(...auto.ruedas.map((r) => (r.pinchada ? 1 : r.desgaste)));
  return D[k];
}
export const minutosDe = (auto, k) => { const d = estadoPieza(auto, k); return d < 0.005 ? 0 : Math.max(1, Math.ceil(TRABAJOS[k].minutos * d)); };
export function repararPieza(auto, k) {
  const D = auto.danio;
  if (k === 'suspension') D.suspension.fill(0); else if (k === 'neumaticos') for (const r of auto.ruedas) Object.assign(r, { desgaste: 0, pinchada: false, presion: auto.ficha.neumatico.presion, temp: 60 }); else D[k] = 0;
}

export function crearRally(clave, { clima = 'seco', semilla = 1, nivel = 1, manejo = 'real' } = {}) {
  const etapas = RALLIES[clave].etapas, r = azar(semilla * 97 + 5);
  // Los rivales rinden distinto en cada etapa, pero siempre cerca de su nivel.
  const rivales = RIVALES.map(([nombre, f]) => ({ nombre, tiempos: etapas.map((e) => referencia(e, clima, 0, manejo) * (f * nivel + (r() - 0.5) * 0.045)) }));
  const x = {
    clave, clima, etapas, actual: 0, tiempos: [], multas: 0, terminado: false,
    anotar(tiempo) { x.tiempos.push(tiempo); x.actual++; x.terminado = x.actual >= etapas.length; },
    total: () => x.tiempos.reduce((a, b) => a + b, 0) + x.multas,
    // Hace los trabajos pedidos. Pasarse de tiempo se paga en segundos. Siempre se carga combustible.
    asistir(auto, piezas) {
      let minutos = 0; for (const k of piezas) { minutos += minutosDe(auto, k); repararPieza(auto, k); }
      const exceso = Math.max(0, minutos - ASISTENCIA); x.multas += exceso * MULTA;
      const falta = auto.ficha.combustible - auto.combustible; auto.combustible += falta; auto.masa += falta; auto.tempMotor = 85; auto.tempFreno = [120, 120];
      return { minutos, multa: exceso * MULTA };
    },
    clasificacion(yo = 'Tú') {
      const n = x.tiempos.length;
      return [{ nombre: yo, tiempo: x.total(), yo: true }, ...rivales.map((q) => ({ nombre: q.nombre, tiempo: q.tiempos.slice(0, n).reduce((a, b) => a + b, 0), yo: false }))].sort((a, b) => a.tiempo - b.tiempo).map((q, i) => ({ puesto: i + 1, ...q }));
    },
  };
  return x;
}
