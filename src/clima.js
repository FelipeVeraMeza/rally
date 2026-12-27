// Hora y tiempo: cuanto llueve, cuanto se ve y de que color es la luz. Datos puros; el dibujo esta en mundo.js.
import { mezclar } from './util.js';

export const HORAS = {
  manana: { sol: [0.62, 0.42, -0.5], luz: '#fff0d6', fuerza: 3.1, alto: '#6f9fce', medio: '#a9cbe2', bajo: '#dfe6e2', cielo: '#cfe2f2', suelo: '#7d7a5c', ambiental: 1.35, niebla: '#cfd9da', vista: 620, temperatura: 12, faros: false },
  tarde: { sol: [-0.55, 0.36, 0.45], luz: '#ffd9a0', fuerza: 3.3, alto: '#3f6da1', medio: '#8db2cc', bajo: '#e6d3ad', cielo: '#bcd3ea', suelo: '#7d6a48', ambiental: 1.3, niebla: '#d9d0ba', vista: 560, temperatura: 22, faros: false },
  nublado: { sol: [0.3, 0.8, 0.2], luz: '#dfe4e8', fuerza: 1.2, alto: '#8c979f', medio: '#a7b0b5', bajo: '#c3c9c9', cielo: '#cfd8de', suelo: '#6b6a5c', ambiental: 2.1, niebla: '#bcc3c3', vista: 430, temperatura: 14, faros: false },
  noche: { sol: [0.4, 0.6, -0.35], luz: '#8fa9d8', fuerza: 0.75, alto: '#060a14', medio: '#0d1628', bajo: '#1a2539', cielo: '#4a608c', suelo: '#1d212c', ambiental: 1.05, niebla: '#0b1220', vista: 330, temperatura: 6, faros: true },
};
export const CLIMAS = {
  seco: { lluvia: 0, vista: 1, luz: 1, gotas: 0 },
  lluvia: { lluvia: 1, vista: 0.55, luz: 0.45, gotas: 1 },
  niebla: { lluvia: 0.25, vista: 0.2, luz: 0.4, gotas: 0 },
};

const partes = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mezclaColor = (a, b, t) => { const p = partes(a), q = partes(b); return `#${p.map((v, i) => Math.round(mezclar(v, q[i], t)).toString(16).padStart(2, '0')).join('')}`; };

export function crearAmbiente(hora = 'tarde', clima = 'seco', nevado = false) {
  const h = HORAS[hora] ?? HORAS.tarde, c = CLIMAS[clima] ?? CLIMAS.seco, gris = hora === 'noche' ? '#0b0f16' : '#aab2b5', t = 1 - c.luz;
  return {
    hora, clima, sol: h.sol, luz: mezclaColor(h.luz, gris, t * 0.7), fuerza: h.fuerza * c.luz, ambiental: h.ambiental * (1 + t * 0.35),
    alto: mezclaColor(h.alto, gris, t), medio: mezclaColor(h.medio, gris, t), bajo: mezclaColor(h.bajo, gris, t * 0.9), cielo: h.cielo, suelo: nevado ? mezclaColor(h.suelo, '#cfd8e2', 0.5) : h.suelo,
    niebla: mezclaColor(h.niebla, gris, t * 0.9), vista: Math.max(95, h.vista * c.vista), lluvia: c.lluvia, gotas: c.gotas, nieva: nevado && c.gotas > 0,
    temperatura: h.temperatura - (nevado ? 14 : 0) - c.gotas * 4, faros: h.faros || c.vista < 0.6, noche: hora === 'noche',
  };
}
