// Preferencias del jugador: valores iniciales, limites y correccion de datos guardados.
export const TECLAS = {
  gas: ['ArrowUp', 'KeyW'], freno: ['ArrowDown', 'KeyS'], izq: ['ArrowLeft', 'KeyA'], der: ['ArrowRight', 'KeyD'], mano: ['Space'], embrague: ['ShiftLeft'],
  subir: ['KeyE'], bajar: ['KeyQ'], reaparecer: ['KeyR'], camara: ['KeyC'], atras: ['KeyB'], telemetria: ['KeyT'], sonido: ['KeyM'], reiniciar: ['Backspace'], pausa: ['Escape', 'KeyP'],
};
export const BOTONES = { gas: 7, freno: 6, mano: 0, embrague: 1, subir: 5, bajar: 4, reaparecer: 3, camara: 2, atras: 11, telemetria: 8, sonido: 13, reiniciar: 12, pausa: 9 };
export const ACCIONES = Object.keys(TECLAS);

const lista = (d, ...o) => ({ d, o }), rango = (d, min, max, paso) => ({ d, min, max, paso });
export const DEF = {
  idioma: lista('auto', 'auto', 'es', 'en'), unidades: lista('km/h', 'km/h', 'mph'), piloto: { d: '', texto: 16 }, dorsal: rango(7, 1, 99, 1), color: lista('azul', 'azul', 'rojo', 'verde', 'blanco', 'negro', 'naranja'),
  manejo: lista('agil', 'agil', 'real'), frenos: true, traccion: true, volante: true, largada: false, automatico: true, embrague: false, danios: true,
  sensibilidad: rango(1, 0.5, 1.5, 0.1), zona: rango(0.1, 0, 0.3, 0.02), vibracion: rango(1, 0, 1, 0.1),
  camara: lista('lejos', 'lejos', 'cerca', 'capo', 'cabina'), campo: rango(0, -15, 15, 5), sacudida: true, movimiento: lista('auto', 'auto', 'normal', 'reducido'),
  calidad: lista('media', 'baja', 'media', 'alta'), automatica: true, cuadros: lista('libre', 'libre', '60', '30'), mostrarCuadros: false,
  general: rango(0.8, 0, 1, 0.1), motor: rango(0.8, 0, 1, 0.1), ambiente: rango(0.8, 0, 1, 0.1), voz: rango(1, 0, 1, 0.1),
  copiloto: true, subtitulos: true, anticipo: rango(1, 0.6, 1.6, 0.1),
  telemetria: false, mapa: true, estado: true, fantasma: true, tamano: rango(1, 0.8, 1.4, 0.1), daltonico: false, tactil: lista('auto', 'auto', 'siempre', 'nunca'),
};

const corregir = (def, v) => {
  if (typeof def === 'boolean') return typeof v === 'boolean' ? v : def;
  if (def.o) return def.o.includes(v) ? v : def.d;
  if (def.texto) return typeof v === 'string' ? v.replace(/[<>&"'\p{C}]/gu, '').trim().slice(0, def.texto) : def.d;
  if (!Number.isFinite(v)) return def.d;
  return Math.round(Math.min(def.max, Math.max(def.min, v)) * 100) / 100;
};

function validarTeclas(t) {
  const r = {}, usadas = new Set();
  for (const a of ACCIONES) { const l = Array.isArray(t?.[a]) ? t[a].filter((c) => typeof c === 'string' && /^\w{1,20}$/.test(c) && !usadas.has(c)).slice(0, 2) : []; l.forEach((c) => usadas.add(c)); r[a] = l; }
  // Una accion nunca queda sin tecla
  for (const a of ACCIONES) if (!r[a].length) { r[a] = TECLAS[a].filter((c) => !usadas.has(c)); if (!r[a].length) return structuredClone(TECLAS); }
  return r;
}
function validarBotones(b) {
  const r = {}; for (const a in BOTONES) r[a] = Number.isInteger(b?.[a]) && b[a] >= 0 && b[a] < 24 ? b[a] : BOTONES[a];
  return new Set(Object.values(r)).size === Object.keys(r).length ? r : { ...BOTONES };
}
// Volantes y pedales que el navegador no reconoce: que eje mueve cada cosa. Clave = nombre del aparato.
function validarEjes(e) {
  const r = {};
  for (const [id, m] of Object.entries(e && typeof e === 'object' ? e : {}).slice(0, 8)) {
    const ok = ['giro', 'gas', 'freno'].every((k) => Number.isInteger(m?.[k]?.eje) && m[k].eje >= 0 && m[k].eje < 32 && Number.isFinite(m[k].desde) && Number.isFinite(m[k].hasta) && Math.abs(m[k].hasta - m[k].desde) > 0.2);
    if (ok) r[id.slice(0, 120)] = Object.fromEntries(['giro', 'gas', 'freno'].map((k) => [k, { eje: m[k].eje, desde: m[k].desde, hasta: m[k].hasta }]));
  }
  return r;
}

export function validarAjustes(g) {
  const r = {}; for (const k in DEF) r[k] = corregir(DEF[k], g?.[k]);
  r.teclas = validarTeclas(g?.teclas ?? TECLAS); r.botones = validarBotones(g?.botones); r.ejes = validarEjes(g?.ejes);
  return r;
}
// Asigna una tecla o boton; si ya lo usaba otra accion, se intercambian.
export function asignar(mapa, accion, valor) {
  const m = structuredClone(mapa), esLista = Array.isArray(m[accion]), previo = esLista ? m[accion][0] : m[accion];
  for (const a in m) {
    if (esLista && m[a].includes(valor)) m[a] = a === accion ? m[a].filter((c) => c !== valor) : m[a].map((c) => (c === valor ? previo : c));
    else if (!esLista && m[a] === valor && a !== accion) m[a] = previo;
  }
  if (esLista) m[accion] = [valor, ...m[accion].filter((c) => c !== previo && c !== valor)].slice(0, 2); else m[accion] = valor;
  return m;
}
// Hay ayudas de manejo activas? Los récords se guardan aparte.
export const conAyudas = (a) => a.frenos || a.traccion || a.volante;
