// Contenido de cada menu del juego.
import { ACCIONES, asignar, BOTONES, DEF, TECLAS, validarAjustes } from './ajustes.js';
import { crearEditor } from './editor.js';
import { LECCIONES } from './escuela.js';
import { AJUSTE_BASE, COMPUESTOS, MAPAS, RANGOS, validarAjuste } from './ficha.js';
import { aCSV } from './grabacion.js';
import { graficoComparacion } from './grafico.js';
import { elegirIdioma, t } from './idioma.js';
import { LOGROS } from './logros.js';
import { claveMarca } from './marcas.js';
import { nodo } from './menu.js';
import { ASISTENCIA, crearRally, estadoPieza, MEDALLAS, minutosDe, MULTA, RALLIES, referencia, TRABAJOS } from './rally.js';
import { NOMBRES_SUP } from './superficies.js';
import { TRAMOS_BASE } from './tramos.js';
import { validarTramoPropio } from './trazado.js';
import { formatoTiempo } from './util.js';
import { nombreTecla, NOMBRES } from './entrada.js';


const CLIMA = [['seco', 'Seco'], ['lluvia', 'Lluvia'], ['niebla', 'Niebla']], HORA = [['manana', 'Mañana'], ['tarde', 'Tarde'], ['nublado', 'Nublado'], ['noche', 'Noche']], MEDALLA = { oro: 'Oro', plata: 'Plata', bronce: 'Bronce' };
const SUPERFICIE = { ripio: 'Ripio', arena: 'Arena', barro: 'Barro', nieve: 'Nieve', hielo: 'Hielo', asfalto: 'Asfalto' };
const ROTULO = {
  idioma: 'Idioma', unidades: 'Velocidad en', piloto: 'Tu nombre', dorsal: 'Número del auto', color: 'Color del auto', manejo: 'Tipo de manejo', frenos: 'Ayuda de frenos', traccion: 'Control de tracción', volante: 'Ayuda de volante', largada: 'Control de largada', automatico: 'Cambios automáticos', embrague: 'Embrague manual', danios: 'Daños',
  sensibilidad: 'Sensibilidad del volante', zona: 'Zona muerta de la palanca', vibracion: 'Vibración', camara: 'Cámara', campo: 'Ángulo de visión', sacudida: 'Temblor de cámara', movimiento: 'Movimiento de cámara', calidad: 'Calidad gráfica', automatica: 'Ajustar nitidez sola', cuadros: 'Límite de cuadros', mostrarCuadros: 'Mostrar cuadros por segundo',
  general: 'Volumen general', motor: 'Motor', ambiente: 'Camino y ambiente', voz: 'Voz del copiloto', copiloto: 'Copiloto', subtitulos: 'Subtítulos del copiloto', anticipo: 'Anticipación del copiloto', telemetria: 'Telemetría', mapa: 'Mapa', estado: 'Estado del auto', fantasma: 'Fantasma', tamano: 'Tamaño de los indicadores', daltonico: 'Colores para daltonismo', tactil: 'Botones en pantalla',
};
const VALOR = { auto: 'Automático', es: 'Español', en: 'English', 'km/h': 'km/h', mph: 'mph', azul: 'Azul', rojo: 'Rojo', verde: 'Verde', blanco: 'Blanco', negro: 'Negro', naranja: 'Naranja', lejos: 'Lejos', cerca: 'Cerca', capo: 'Capó', cabina: 'Cabina', normal: 'Normal', reducido: 'Reducido', baja: 'Baja', media: 'Media', alta: 'Alta', libre: 'Sin límite', 60: '60', 30: '30', siempre: 'Siempre', nunca: 'Nunca', agil: 'Ágil', real: 'Realista' };
const REGLAJE = { altura: 'Altura (mm)', resortes: 'Resortes', amortiguadores: 'Amortiguadores', barras: 'Barras estabilizadoras', reparto: 'Freno adelante (%)', relaciones: 'Marchas largas', bloqueo: 'Bloqueo de diferenciales', presion: 'Presión (bar)', caida: 'Caída (grados)', convergencia: 'Convergencia (grados)' };
const ACCION = { gas: 'Acelerar', freno: 'Frenar', izq: 'Doblar a la izquierda', der: 'Doblar a la derecha', mano: 'Freno de mano', embrague: 'Embrague', subir: 'Subir cambio', bajar: 'Bajar cambio', reaparecer: 'Volver al camino', camara: 'Cambiar cámara', atras: 'Mirar atrás', telemetria: 'Telemetría', sonido: 'Silenciar', reiniciar: 'Reiniciar (mantener)', pausa: 'Pausa' };
const GOMA = { blando: 'Blando', medio: 'Medio', duro: 'Duro' }, MAPA = { ahorro: 'Ahorro', normal: 'Normal', ataque: 'Ataque' };

// Todos los textos de las listas de arriba, para revisar que tengan traduccion.
export const TEXTOS = [CLIMA.map((x) => x[1]), HORA.map((x) => x[1]), ...[MEDALLA, SUPERFICIE, ROTULO, VALOR, REGLAJE, ACCION, GOMA, MAPA].map(Object.values)].flat();

export function crearPantallas({ menu, juego, ajustes, almacen, marcas, logros, entrada, hud, sonido, tactil }) {
  const g = almacen.leer('eleccion', (d) => (d && typeof d === 'object' ? d : undefined), {}), p = {};
  const propios = () => almacen.leer('tramos', (l) => (Array.isArray(l) ? l.map(validarTramoPropio).filter(Boolean).slice(0, 20) : undefined), []), todos = () => [...TRAMOS_BASE, ...propios()];
  const def = (id) => todos().find((d) => d.id === id) ?? TRAMOS_BASE[0], una = (l, v, d) => (l.some((x) => x[0] === v) ? v : d);
  const e = { def: def(g.tramo), clima: una(CLIMA, g.clima, 'seco'), hora: una(HORA, g.hora, def(g.tramo).hora) }; let reglaje = almacen.leer('reglaje', validarAjuste, { ...AJUSTE_BASE }), espera = 0;
  p.eleccion = e; p.reglaje = () => reglaje;
  const guardarEleccion = () => almacen.guardar('eleccion', { tramo: e.def.id, clima: e.clima, hora: e.hora });
  p.guardar = () => { almacen.guardar('ajustes', ajustes); };
  const tr = (l) => l.map(([k, v]) => [k, t(v)]), opciones = (o) => Object.entries(o).map(([k, v]) => [k, t(v)]), km = (d) => (d.id === juego.sesion?.pista.def.id ? `${(juego.sesion.pista.n / 1000).toFixed(1)} km` : '');
  const suelos = (d) => [...new Set(d.superficie.map((x) => t(SUPERFICIE[x[1]])))].join(' / ');

  // Carga lo elegido, con una pausa corta para poder recorrer la lista sin esperar cada tramo.
  function preparar(ya = false) { clearTimeout(espera); return new Promise((r) => { espera = setTimeout(async () => { const ok = await juego.cargar(e, { reglaje }); if (ok && menu.id === 'inicio') p.inicio(); r(ok); }, ya ? 0 : 450); }); }
  p.preparar = preparar;
  async function correr() { sonido.iniciar(); juego.rally = null; if (juego.sesion?.pista.def !== e.def || juego.estado === 'cargando') await preparar(true); else await juego.cargar(e, { reglaje }); juego.largar(); }
  p.correr = correr;

  p.inicio = () => {
    juego.rally = null; const r = marcas.record(juego.clave(e)), base = referencia(e.def.id, e.clima, 0, ajustes.manejo), metas = e.def.propio ? '' : Object.entries(MEDALLAS).map(([k, f]) => `${t(MEDALLA[k])} ${formatoTiempo(base * f)}`).join(' · ');
    menu.mostrar({ id: 'inicio', titulo: 'Rally', foco: 'largar', otra: p.inicio, items: [
      { boton: t('Largar'), principal: true, fn: correr, clave: 'largar' },
      { opcion: t('Tramo'), clave: 'tramo', valor: e.def.id, opciones: todos().map((d) => [d.id, d.nombre]), fn: (v) => { e.def = def(v); if (!e.def.propio) e.hora = e.def.hora; guardarEleccion(); p.inicio(); preparar(); } },
      { opcion: t('Clima'), clave: 'clima', valor: e.clima, opciones: tr(CLIMA), fn: (v) => { e.clima = v; guardarEleccion(); p.inicio(); preparar(); } }, { opcion: t('Hora'), clave: 'hora', valor: e.hora, opciones: tr(HORA), fn: (v) => { e.hora = v; guardarEleccion(); p.inicio(); preparar(); } },
      { texto: [[suelos(e.def), km(e.def)].filter(Boolean).join(', '), r ? `${t('Récord')} ${formatoTiempo(r.tiempo)}` : t('Sin récord todavía'), metas].filter(Boolean).join('. ') + '.', suave: true },
      { botones: [{ boton: t('Rally por etapas'), fn: p.elegirRally, clave: 'rally' }, { boton: t('Escuela'), fn: p.escuela, clave: 'escuela' }, { boton: t('Preparar el auto'), fn: p.auto, clave: 'auto' }, { boton: t('Dibujar un tramo'), fn: p.editor, clave: 'editor' }, { boton: t('Tiempos'), fn: p.tiempos, clave: 'tiempos' }, { boton: t('Logros'), fn: p.logros, clave: 'logros' }, { boton: t('Ajustes'), fn: () => p.ajustes(p.inicio), clave: 'ajustes' }, { boton: t('Cómo se juega'), fn: p.ayuda, clave: 'ayuda' }] },
    ] });
  };

  const filasControles = () => { const n = (a) => t(entrada.nombre(a)), tecla = entrada.tipo() === 'teclado'; return [...(tecla ? [['↑ ↓ ← →', t('manejar (también WASD)')]] : [[`${n('gas')}, ${n('freno')}`, t('acelerar y frenar')], [n('giro'), t('doblar')]]), [n('mano'), t('freno de mano, para derrapar')], [`${n('subir')}, ${n('bajar')}`, t('subir y bajar cambio')], [n('reaparecer'), t('volver al camino (+5 segundos)')], [n('camara'), t('cambiar cámara')], [n('atras'), t('mirar atrás')], [n('telemetria'), t('telemetría')], [n('reiniciar'), t('mantener para reiniciar')], [n('pausa'), t('pausa')]]; };
  p.ayuda = () => menu.mostrar({ id: 'ayuda', titulo: t('Cómo se juega'), volver: p.inicio, otra: p.ayuda, texto: t('Llega a la meta en el menor tiempo. Frena antes de la curva: con las ruedas bloqueadas el auto no dobla. El copiloto avisa las curvas de 1 (muy cerrada) a 5 (casi recta).'), items: [{ lista: filasControles() }, { texto: t('Si es tu primera vez, parte por la escuela.'), suave: true }, { boton: t('Ir a la escuela'), fn: p.escuela }] });

  p.pausa = (motivo = '') => {
    const { carrera, modo } = juego.sesion;
    menu.mostrar({ id: 'pausa', titulo: t('Pausa'), otra: () => p.pausa(motivo), texto: motivo || (modo === 'leccion' ? t(juego.sesion.leccion.texto) : t('Llevas {tiempo}.', { tiempo: formatoTiempo(carrera.tiempo) })), items: [
      { boton: t('Seguir'), principal: true, fn: juego.seguir }, { lista: filasControles() },
      { botones: [juego.rally ? null : { boton: t('Reiniciar'), fn: juego.reiniciar }, { boton: t('Tomar una foto'), fn: juego.foto }, { boton: t('Ajustes'), fn: () => p.ajustes(() => p.pausa(motivo)) }, { boton: juego.rally ? t('Abandonar el rally') : t('Terminar'), fn: () => { juego.salir(); (modo === 'leccion' ? p.escuela : p.inicio)(); } }].filter(Boolean) },
    ] });
  };
  p.foto = () => menu.mostrar({ id: 'foto', titulo: t('Foto'), items: [{ botones: [{ boton: t('Guardar foto'), fn: juego.guardarFoto }, { boton: '‹', fn: () => juego.accion('izquierda') }, { boton: '›', fn: () => juego.accion('derecha') }, { boton: t('Volver'), fn: () => juego.accion('volver') }] }] });
  p.repeticion = () => menu.mostrar({ id: 'repeticion', titulo: t('Repetición'), items: [{ botones: [{ boton: t('Pausa'), fn: () => juego.accion('aceptar') }, { boton: '‹‹', fn: () => juego.accion('izquierda') }, { boton: '››', fn: () => juego.accion('derecha') }, { boton: t('Cámara'), fn: () => juego.accion('camara') }, { boton: t('Volver'), fn: juego.dejarRepeticion }] }] });

  p.meta = (u) => {
    const mejor = u.anterior && u.tiempo >= u.anterior.tiempo, dif = u.anterior ? Math.abs(u.tiempo - u.anterior.tiempo).toFixed(2) : '', frases = [];
    if (juego.rally) return p.finEtapa(u);
    frases.push(!u.anterior ? t('Primer tiempo en este tramo.') : mejor ? t('Quedaste a {s} s de tu récord.', { s: dif }) : t('Nuevo récord, {s} s mejor que el anterior.', { s: dif }));
    if (u.medalla) frases.push(t('Medalla de {m}.', { m: t(MEDALLA[u.medalla]).toLowerCase() })); if (u.pena) frases.push(t('Incluye {s} segundos por volver al camino.', { s: u.pena })); for (const l of u.nuevos) frases.push(t('Logro: {l}.', { l: t(l.nombre) }));
    return menu.mostrar({ id: 'meta', titulo: formatoTiempo(u.tiempo), texto: frases.join(' '), otra: () => p.meta(u), items: [
      { boton: t('Correr de nuevo'), principal: true, fn: () => { if (juego.puedeAceptar()) juego.largar(); } },
      { cabeza: [t('Parcial'), t('Tiempo'), t('Diferencia')], tabla: u.parciales.map((x, i, a) => { const q = u.anterior?.parciales[i], z = q == null || Math.abs(x - q) < 0.005 ? null : x - q; return { celdas: [String(i + 1), formatoTiempo(x - (a[i - 1] ?? 0)), z == null ? '' : `${z < 0 ? '−' : '+'}${Math.abs(z).toFixed(2)}`], clase: z == null ? '' : z < 0 ? 'bien' : 'mal' }; }) },
      { botones: [{ boton: t('Ver repetición'), fn: juego.repetir }, { boton: t('Comparar'), fn: () => p.comparar(u) }, { boton: t('Guardar telemetría'), fn: () => juego.descargar(new Blob([aCSV(u.grabacion)], { type: 'text/csv' }), `rally-${e.def.id}.csv`) }, { boton: t('Preparar el auto'), fn: p.auto }, { boton: t('Menú'), fn: () => { juego.salir(); p.inicio(); } }] },
    ] });
  };
  p.comparar = (u) => { const otra = u.previo; menu.mostrar({ id: 'comparar', titulo: t('Comparar'), ancho: true, volver: () => p.meta(u), otra: () => p.comparar(u), texto: otra ? t('Tu vuelta contra tu récord anterior, metro a metro.') : t('Todavía no hay otra vuelta para comparar. Corre de nuevo este tramo.'), items: [{ nodo: graficoComparacion(u.grabacion, otra) }] }); };

  // --- Rally
  p.elegirRally = () => menu.mostrar({ id: 'elegirRally', titulo: 'Rally', volver: p.inicio, otra: p.elegirRally, texto: t('Los tiempos de todas las etapas se suman. Los daños siguen de una etapa a la otra y entre medio tienes {m} minutos de asistencia.', { m: ASISTENCIA }), items: [
    { opcion: t('Clima'), clave: 'clima', valor: e.clima, opciones: tr(CLIMA), fn: (v) => { e.clima = v; guardarEleccion(); } },
    ...Object.entries(RALLIES).map(([k, r], i) => ({ boton: r.nombre, principal: !i, nota: r.etapas.map((x) => def(x).nombre).join(', '), fn: () => empezarRally(k) })) ] });
  let herencia = null;
  function empezarRally(k) { sonido.iniciar(); juego.rally = crearRally(k, { clima: e.clima, manejo: ajustes.manejo, semilla: (almacen.leer('rallies', Number, 0) || 0) + 1 }); almacen.guardar('rallies', juego.rally ? (almacen.leer('rallies', Number, 0) || 0) + 1 : 1); herencia = null; etapa(); }
  async function etapa() { const r = juego.rally, d = def(r.etapas[r.actual]); if (await juego.cargar({ def: d, clima: r.clima, hora: d.hora }, { reglaje, heredar: herencia })) juego.largar({ conservar: r.actual > 0 }); }
  const clasificacion = () => ({ cabeza: ['', t('Piloto'), t('Tiempo'), t('Diferencia')], tabla: juego.rally.clasificacion(ajustes.piloto || t('Tú')).map((q, i, l) => ({ clase: q.yo ? 'yo' : '', celdas: [String(q.puesto), q.nombre, formatoTiempo(q.tiempo), i ? `+${(q.tiempo - l[0].tiempo).toFixed(1)}` : ''] })) });
  p.finEtapa = (u) => {
    const r = juego.rally;
    if (r.terminado) { const puesto = r.clasificacion().find((q) => q.yo).puesto, nuevos = logros.evento({ tipo: 'rally', puesto }); return menu.mostrar({ id: 'finRally', titulo: t('Puesto {n}', { n: puesto }), ancho: true, otra: () => p.finEtapa(u), texto: [t('Terminaste el {r} en {tiempo}.', { r: RALLIES[r.clave].nombre, tiempo: formatoTiempo(r.total()) }), r.multas ? t('Incluye {s} segundos por exceso de asistencia.', { s: r.multas }) : '', ...nuevos.map((l) => t('Logro: {l}.', { l: t(l.nombre) }))].filter(Boolean).join(' '), items: [clasificacion(), { boton: t('Menú'), principal: true, fn: () => { juego.salir(); p.inicio(); } }] }); }
    return p.asistencia(u, Object.fromEntries(Object.keys(TRABAJOS).map((k) => [k, false])));
  };
  p.asistencia = (u, elegidos) => {
    const r = juego.rally, a = juego.sesion.auto, minutos = Object.keys(TRABAJOS).reduce((m, k) => m + (elegidos[k] ? minutosDe(a, k) : 0), 0), exceso = Math.max(0, minutos - ASISTENCIA), sig = def(r.etapas[r.actual]), piezas = Object.keys(TRABAJOS).filter((k) => minutosDe(a, k) > 0);
    menu.mostrar({ id: 'asistencia', titulo: t('Asistencia'), ancho: true, foco: 'seguir', otra: () => p.asistencia(u, elegidos), texto: t('Etapa {n} de {m}: {tiempo}. Elige qué reparar antes de {tramo}.', { n: r.actual, m: r.etapas.length, tiempo: formatoTiempo(u.tiempo), tramo: sig.nombre }), items: [
      piezas.length ? null : { texto: t('El auto está sin daños.') },
      ...piezas.map((k) => ({ opcion: t(TRABAJOS[k].nombre), clave: k, valor: elegidos[k], opciones: [[false, `${Math.round(estadoPieza(a, k) * 100)} % ${t('de daño')}`], [true, `${t('Reparar')}, ${minutosDe(a, k)} min`]], fn: (v) => { p.asistencia(u, { ...elegidos, [k]: v }); } })),
      { texto: exceso ? t('{m} de {x} minutos. El exceso suma {s} segundos.', { m: minutos, x: ASISTENCIA, s: exceso * MULTA }) : t('{m} de {x} minutos.', { m: minutos, x: ASISTENCIA }) },
      { boton: t('Siguiente etapa'), principal: true, clave: 'seguir', fn: () => { if (!juego.puedeAceptar()) return; r.asistir(a, Object.keys(elegidos).filter((k) => elegidos[k])); herencia = juego.sesion.estadoAuto(); if (elegidos.carroceria) juego.modelo.enderezar(); etapa(); } }, clasificacion(),
    ] });
  };

  // --- Escuela
  const aprobadas = () => almacen.leer('escuela', (l) => (Array.isArray(l) ? l.filter((x) => LECCIONES.some((y) => y.id === x)) : undefined), []);
  p.escuela = () => { const hechas = aprobadas(); menu.mostrar({ id: 'escuela', titulo: t('Escuela'), volver: p.inicio, otra: p.escuela, texto: t('Seis lecciones cortas en el primer tramo. Sin daños y sin reloj.'), items: LECCIONES.map((l) => ({ boton: `${hechas.includes(l.id) ? '✓ ' : ''}${t(l.nombre)}`, nota: t(l.texto), clave: l.id, fn: () => empezarLeccion(l) })) }); };
  async function empezarLeccion(l) { sonido.iniciar(); juego.rally = null; if (await juego.cargar({ def: TRAMOS_BASE[0], clima: 'seco', hora: 'tarde' }, { reglaje: null })) juego.leccion(l); }
  p.finLeccion = (l, r) => {
    const hechas = aprobadas(); let nuevos = []; if (r.bien && !hechas.includes(l.id)) { hechas.push(l.id); almacen.guardar('escuela', hechas); } if (r.bien) nuevos = logros.evento({ tipo: 'escuela', completa: hechas.length === LECCIONES.length });
    const sig = LECCIONES[LECCIONES.indexOf(l) + 1]; menu.mostrar({ id: 'finLeccion', titulo: r.bien ? t('Aprobada') : t('Otra vez'), otra: () => p.finLeccion(l, r), texto: r.bien ? [t(l.nombre) + '.', ...nuevos.map((x) => t('Logro: {l}.', { l: t(x.nombre) }))].join(' ') : traducirMotivo(r.motivo), items: [
      r.bien && sig ? { boton: `${t('Siguiente')}: ${t(sig.nombre)}`, principal: true, fn: () => juego.puedeAceptar() && empezarLeccion(sig) } : null, { boton: t('Repetir'), principal: !(r.bien && sig), fn: () => juego.puedeAceptar() && empezarLeccion(l) }, { boton: t('Escuela'), fn: () => { juego.salir(); p.escuela(); } } ] });
  };
  const traducirMotivo = (m) => { const n = m.match(/\d+/)?.[0], k = n ? m.replace(n, '{n}') : m; return k.startsWith('Usaste') ? t('Usaste {n} metros. Frena más fuerte desde el principio.', { n }) : t(m); };

  // --- Preparar el auto
  p.auto = () => {
    const cambia = (k) => (v) => { reglaje = validarAjuste({ ...reglaje, [k]: v }); almacen.guardar('reglaje', reglaje); }, guardados = almacen.leer('reglajes', (o) => (o && typeof o === 'object' ? Object.fromEntries([1, 2, 3].filter((i) => o[i]).map((i) => [i, validarAjuste(o[i])])) : undefined), {});
    menu.mostrar({ id: 'auto', titulo: t('Preparar el auto'), ancho: true, otra: p.auto, volver: () => { if (juego.estado === 'meta' && juego.ultima) p.volverMeta(); else { p.inicio(); preparar(true); } }, texto: t('Los cambios se aplican en la próxima largada. Cero es el ajuste normal de ripio.'), items: [
      { opcion: t('Neumáticos'), valor: reglaje.compuesto, opciones: opciones(GOMA), fn: cambia('compuesto') }, { opcion: t('Mapa del motor'), valor: reglaje.mapa, opciones: opciones(MAPA), fn: cambia('mapa') },
      ...Object.entries(RANGOS).map(([k, [min, max, paso]]) => ({ rango: t(REGLAJE[k]), clave: k, min, max, paso, valor: reglaje[k], ver: (v) => String(+v.toFixed(1)).replace('.', ','), fn: cambia(k) })),
      { botones: [{ boton: t('Volver al ajuste normal'), fn: () => { reglaje = { ...AJUSTE_BASE }; almacen.guardar('reglaje', reglaje); p.auto(); } }, ...[1, 2, 3].flatMap((i) => [{ boton: `${t('Guardar')} ${i}`, clave: `g${i}`, fn: () => { almacen.guardar('reglajes', { ...guardados, [i]: reglaje }); p.auto(); } }, { boton: `${t('Cargar')} ${i}`, clave: `c${i}`, apagado: !guardados[i], fn: () => { reglaje = guardados[i]; almacen.guardar('reglaje', reglaje); p.auto(); } }])] },
      { grupo: t('Aspecto') }, campo('color'), campo('dorsal'),
    ] });
  };
  p.volverMeta = () => p.meta(juego.ultima); void COMPUESTOS; void MAPAS;

  // --- Tiempos y logros
  const vista = { id: null, clima: 'seco', noche: false, ayudas: true, manejo: null };
  p.tiempos = () => { vista.id ??= e.def.id; vista.manejo ??= ajustes.manejo; const l = marcas.tabla(claveMarca(vista.id, vista.clima, vista.noche ? 'noche' : 'tarde', vista.ayudas, vista.manejo)), pon = (k) => (v) => { vista[k] = v; p.tiempos(); }; menu.mostrar({ id: 'tiempos', titulo: t('Tiempos'), ancho: true, volver: p.inicio, otra: p.tiempos, items: [
    { opcion: t('Tramo'), valor: vista.id, opciones: todos().map((d) => [d.id, d.nombre]), fn: pon('id') }, { opcion: t('Clima'), valor: vista.clima, opciones: tr(CLIMA), fn: pon('clima') }, { opcion: t('Hora'), valor: vista.noche, opciones: [[false, t('Día')], [true, t('Noche')]], fn: pon('noche') }, { opcion: t('Tipo de manejo'), valor: vista.manejo, opciones: [['agil', t('Ágil')], ['real', t('Realista')]], fn: pon('manejo') }, { opcion: t('Ayudas'), valor: vista.ayudas, opciones: [[true, t('Con ayudas')], [false, t('Sin ayudas')]], fn: pon('ayudas') },
    l.length ? { cabeza: ['', t('Tiempo'), t('Piloto'), t('Fecha')], tabla: l.map((m, i) => [String(i + 1), formatoTiempo(m.tiempo), m.nombre || '—', m.fecha]) } : { texto: t('Todavía no hay tiempos aquí.') } ] }); };
  p.logros = () => { const h = logros.historia; menu.mostrar({ id: 'logros', titulo: t('Logros'), ancho: true, volver: p.inicio, otra: p.logros, texto: t('{n} de {m}. Has corrido {k} km.', { n: h.hechos.length, m: LOGROS.length, k: (h.metros / 1000).toFixed(1) }), items: [{ tabla: LOGROS.map((l) => ({ clase: h.hechos.includes(l.id) ? 'yo' : 'apagado', celdas: [h.hechos.includes(l.id) ? '✓' : '', t(l.nombre), t(l.texto)] })) }] }); };

  // --- Dibujar tramos
  p.editor = () => crearEditor({ menu, almacen, propios, volver: p.inicio, correr: (d) => { e.def = def(d.id); e.clima = 'seco'; e.hora = 'tarde'; guardarEleccion(); p.inicio(); correr(); }, borrar: (d) => { almacen.guardar('tramos', propios().filter((x) => x.id !== d.id)); if (e.def.id === d.id) { e.def = TRAMOS_BASE[0]; guardarEleccion(); preparar(); } } });

  // --- Ajustes
  const alCambiar = { calidad: () => preparar(), general: () => sonido.volumen(), motor: () => sonido.volumen(), ambiente: () => sonido.volumen(), idioma: () => { document.documentElement.lang = elegirIdioma(ajustes.idioma); menu.refrescar(); }, tactil: () => tactil.mostrar(ajustes.tactil), color: () => juego.vestir(), dorsal: () => juego.vestir(), tamano: () => juego.medir(), automatica: () => juego.medir(), vibracion: (v) => entrada.vibrar(v, v), copiloto: () => sonido.callar(), automatico: () => menu.refrescar() };
  function campo(k) {
    const d = DEF[k], fn = (v) => { ajustes[k] = v; p.guardar(); alCambiar[k]?.(v); }, r = t(ROTULO[k]);
    if (typeof d === 'boolean') return { opcion: r, clave: k, valor: ajustes[k], opciones: [[true, t('Sí')], [false, t('No')]], fn }; if (d.o) return { opcion: r, clave: k, valor: ajustes[k], opciones: d.o.map((v) => [v, t(VALOR[v] ?? v)]), fn }; if (d.texto) return { campo: r, valor: ajustes[k], maximo: d.texto, fn: (v) => { ajustes[k] = validarAjustes({ piloto: v }).piloto; p.guardar(); } };
    return { rango: r, clave: k, min: d.min, max: d.max, paso: d.paso, valor: ajustes[k], ver: d.max <= 1.6 ? (v) => `${Math.round(v * 100)} %` : String, fn };
  }
  const seccion = (titulo, claves, extra = []) => (volver) => { const yo = () => menu.mostrar({ id: titulo, titulo: t(titulo), ancho: true, volver, otra: yo, items: [...claves.filter((k) => k !== 'embrague' || !ajustes.automatico).map(campo), ...extra.map((x) => ({ ...x, texto: t(x.texto) }))] }); yo(); };
  const manejo = seccion('Manejo', ['manejo', 'frenos', 'traccion', 'volante', 'largada', 'automatico', 'embrague', 'danios', 'sensibilidad', 'zona', 'vibracion'], [{ texto: 'Ágil dobla y agarra más, como un juego de carreras. Realista usa el agarre de un auto de verdad.', suave: true }, { texto: 'Los tiempos van en tablas distintas según el tipo de manejo y las ayudas.', suave: true }]), pantalla = seccion('Pantalla', ['calidad', 'automatica', 'cuadros', 'mostrarCuadros', 'camara', 'campo', 'sacudida', 'movimiento', 'mapa', 'estado', 'telemetria', 'fantasma', 'tamano', 'daltonico', 'tactil', 'unidades']), audio = seccion('Sonido', ['general', 'motor', 'ambiente', 'voz', 'copiloto', 'subtitulos', 'anticipo']);
  p.ajustes = (volver) => { const yo = () => p.ajustes(volver); menu.mostrar({ id: 'ajustes', titulo: t('Ajustes'), volver, otra: yo, items: [campo('idioma'), campo('piloto'), { botones: [{ boton: t('Manejo'), fn: () => manejo(yo) }, { boton: t('Controles'), fn: () => p.controles(yo) }, { boton: t('Pantalla'), fn: () => pantalla(yo) }, { boton: t('Sonido'), fn: () => audio(yo) }, { boton: t('Mis datos'), fn: () => p.datos(yo) }] }] }); };

  p.controles = (volver) => {
    const yo = () => p.controles(volver), mando = entrada.tipo() === 'teclado' ? 'xbox' : entrada.tipo(), nombres = NOMBRES[mando].botones, crudo = entrada.crudo();
    const pedir = (a) => { menu.mostrar({ id: 'pedir', titulo: t(ACCION[a]), texto: t('Presiona la tecla o el botón que quieres usar. Esc cancela.'), items: [{ boton: t('Cancelar'), fn: () => { entrada.cancelar(); } }] }); entrada.capturar((x) => { if (x?.tecla && x.tecla !== 'Escape') ajustes.teclas = asignar(ajustes.teclas, a, x.tecla); else if (x && x.boton != null && a in BOTONES) ajustes.botones = asignar(ajustes.botones, a, x.boton); p.guardar(); yo(); }); };
    menu.mostrar({ id: 'controles', titulo: t('Controles'), ancho: true, volver, otra: yo, texto: t('Elige una acción para cambiar su tecla o su botón. Si ya estaba ocupado, se intercambian.'), items: [
      ...ACCIONES.map((a) => ({ opcion: t(ACCION[a]), clave: a, valor: 0, opciones: [[0, `${ajustes.teclas[a].map((c) => t(nombreTecla(c))).join(' / ')}${a in BOTONES ? `  ·  ${t(nombres[ajustes.botones[a]] ?? `Botón ${ajustes.botones[a] + 1}`)}` : ''}`]], fn: () => pedir(a) })),
      crudo && !crudo.estandar ? { boton: t('Configurar volante o mando no reconocido'), fn: () => p.calibrar(volver) } : null, { boton: t('Volver a los controles originales'), clave: 'original', fn: () => { ajustes.teclas = structuredClone(TECLAS); ajustes.botones = { ...BOTONES }; p.guardar(); yo(); } } ] });
  };
  // Volante no reconocido: se mueve cada cosa a su tope y se guarda que eje cambio.
  p.calibrar = (volver) => {
    const pasos = [['giro', 'Gira el volante todo a la derecha y déjalo ahí.'], ['gas', 'Suelta el volante y pisa el acelerador a fondo.'], ['freno', 'Suelta el acelerador y pisa el freno a fondo.']], reposo = entrada.crudo()?.ejes, mapa = {}; let i = 0;
    const seguir = () => { const ahora = entrada.crudo(); if (!ahora || !reposo) return p.controles(volver); let eje = -1, mayor = 0.3; ahora.ejes.forEach((v, k) => { const d = Math.abs(v - reposo[k]); if (d > mayor && !Object.values(mapa).some((m) => m.eje === k)) { mayor = d; eje = k; } }); if (eje < 0) { menu.decir(t('No se movió nada. {paso}', { paso: t(pasos[i][1]) })); return null; } mapa[pasos[i][0]] = { eje, desde: reposo[eje], hasta: ahora.ejes[eje] }; if (++i < 3) return pantallaPaso(); ajustes.ejes = validarAjustes({ ejes: { ...ajustes.ejes, [ahora.id]: mapa } }).ejes; p.guardar(); return p.controles(volver); };
    const pantallaPaso = () => menu.mostrar({ id: `calibrar${i}`, titulo: t('Volante'), texto: `${i + 1}/3. ${t(pasos[i][1])}`, volver: () => p.controles(volver), items: [{ boton: t('Listo'), principal: true, fn: seguir }] }); pantallaPaso();
  };
  p.datos = (volver) => {
    let caja; const yo = () => p.datos(volver); menu.mostrar({ id: 'datos', titulo: t('Mis datos'), ancho: true, volver, otra: yo, texto: almacen.falla ? t('Este navegador no deja guardar: tus tiempos se pierden al cerrar.') : t('Todo se guarda solo en este navegador. El juego no envía nada a internet.'), items: [
      { boton: t('Guardar copia en un archivo'), fn: () => juego.descargar(new Blob([almacen.exportar()], { type: 'application/json' }), 'rally-datos.json') }, { area: t('Pega aquí una copia para recuperarla'), usar: (c) => { caja = c; } }, { boton: t('Recuperar copia'), fn: () => { if (almacen.importar(caja.value)) location.reload(); else menu.decir(t('Ese texto no es una copia válida. No se cambió nada.')); } },
      { boton: t('Borrar todos mis datos'), fn: () => menu.mostrar({ id: 'borrar', titulo: t('Borrar'), texto: t('Se borran tus tiempos, logros, tramos y ajustes. No se puede deshacer.'), volver: yo, rotuloVolver: t('No borrar'), items: [{ boton: t('Borrar todo'), fn: () => { almacen.vaciar(); location.reload(); } }] }) } ] });
  };
  void hud; void nodo; void NOMBRES_SUP; return p;
}
