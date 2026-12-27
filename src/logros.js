// Logros guardados en este computador. Cada uno mira lo que paso en la ultima carrera o el historial.
export const LOGROS = [
  { id: 'primera', nombre: 'Primera meta', texto: 'Termina un tramo.', si: (e) => e.tipo === 'meta' },
  { id: 'limpia', nombre: 'Sin un rasguño', texto: 'Termina un tramo sin chocar ni salirte.', si: (e) => e.tipo === 'meta' && !e.golpes && e.fuera < 0.5 },
  { id: 'oro', nombre: 'Oro', texto: 'Consigue una medalla de oro.', si: (e) => e.tipo === 'meta' && e.medalla === 'oro' },
  { id: 'todos', nombre: 'Trotamundos', texto: 'Termina los seis tramos del juego.', si: (e, h) => h.tramos.length >= 6 },
  { id: 'solo', nombre: 'A pulso', texto: 'Termina un tramo sin ninguna ayuda.', si: (e) => e.tipo === 'meta' && !e.ayudas },
  { id: 'manual', nombre: 'Caja manual', texto: 'Termina un tramo cambiando tú las marchas.', si: (e) => e.tipo === 'meta' && e.manual },
  { id: 'noche', nombre: 'Ojos de gato', texto: 'Termina un tramo de noche.', si: (e) => e.tipo === 'meta' && e.hora === 'noche' },
  { id: 'lluvia', nombre: 'Bajo el agua', texto: 'Termina un tramo con lluvia.', si: (e) => e.tipo === 'meta' && e.clima === 'lluvia' },
  { id: 'vuelo', nombre: 'Despegue', texto: 'Pasa más de 0,8 segundos en el aire.', si: (e) => e.vuelo > 0.8 },
  { id: 'rapido', nombre: 'A fondo', texto: 'Pasa los 150 km/h.', si: (e) => e.maxima > 150 / 3.6 },
  { id: 'pinchado', nombre: 'En llanta', texto: 'Llega a la meta con una rueda pinchada.', si: (e) => e.tipo === 'meta' && e.pinchadas > 0 },
  { id: 'rally', nombre: 'Rally completo', texto: 'Termina un rally por etapas.', si: (e) => e.tipo === 'rally' },
  { id: 'podio', nombre: 'Podio', texto: 'Queda entre los tres primeros de un rally.', si: (e) => e.tipo === 'rally' && e.puesto <= 3 },
  { id: 'escuela', nombre: 'Licencia', texto: 'Aprueba todas las lecciones.', si: (e) => e.tipo === 'escuela' && e.completa },
  { id: 'trazador', nombre: 'Trazador', texto: 'Dibuja un tramo y termínalo.', si: (e) => e.tipo === 'meta' && e.propio },
  { id: 'maraton', nombre: 'Kilómetros', texto: 'Recorre 100 km en total.', si: (e, h) => h.metros >= 100000 },
];

const validar = (h) => ({ hechos: (Array.isArray(h?.hechos) ? h.hechos : []).filter((i) => LOGROS.some((l) => l.id === i)), tramos: (Array.isArray(h?.tramos) ? h.tramos : []).filter((x) => typeof x === 'string').slice(0, 50), metros: Number.isFinite(h?.metros) && h.metros > 0 ? h.metros : 0 });

export function crearLogros(almacen) {
  const h = almacen.leer('logros', validar, validar(null));
  return {
    historia: h,
    evento(e) {
      if (e.metros > 0) h.metros += e.metros;
      if (e.tipo === 'meta' && !e.propio && !h.tramos.includes(e.tramo)) h.tramos.push(e.tramo);
      const nuevos = LOGROS.filter((l) => !h.hechos.includes(l.id) && l.si(e, h)); h.hechos.push(...nuevos.map((l) => l.id));
      almacen.guardar('logros', h); return nuevos;
    },
  };
}
