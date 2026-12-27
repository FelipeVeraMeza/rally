// Tabla de los diez mejores tiempos por tramo, clima y tipo de manejo, con el fantasma del mejor.
import { desempacar, empacar } from './grabacion.js';

const validaTabla = (l) => (Array.isArray(l) ? l.filter((m) => m?.tiempo > 0 && m.tiempo < 36000 && Array.isArray(m.parciales) && m.parciales.every(Number.isFinite))
  .map((m) => ({ tiempo: m.tiempo, parciales: m.parciales, nombre: String(m.nombre ?? '').slice(0, 16), fecha: String(m.fecha ?? '').slice(0, 10) })).sort((a, b) => a.tiempo - b.tiempo).slice(0, 10) : undefined);

export const claveMarca = (tramo, clima, hora, ayudas, manejo = 'real') => `${tramo}.${clima}${hora === 'noche' ? '.noche' : ''}.${ayudas ? 'ayudas' : 'libre'}${manejo === 'agil' ? '.agil' : ''}`;

export function crearMarcas(almacen) {
  const m = {
    tabla: (clave) => almacen.leer(`marcas.${clave}`, validaTabla, []),
    record: (clave) => m.tabla(clave)[0] ?? null,
    fantasma: (clave) => almacen.leer(`fantasma.${clave}`, desempacar, null),
    // Devuelve el puesto (1 a 10) o 0 si no entro en la tabla.
    agregar(clave, marca, grabacion = null) {
      const t = [...m.tabla(clave), marca].sort((a, b) => a.tiempo - b.tiempo).slice(0, 10), puesto = t.indexOf(marca) + 1;
      if (puesto) almacen.guardar(`marcas.${clave}`, t);
      if (puesto === 1 && grabacion?.n > 1) almacen.guardar(`fantasma.${clave}`, empacar(grabacion));
      return puesto;
    },
    borrar(clave) { almacen.borrar(`marcas.${clave}`); almacen.borrar(`fantasma.${clave}`); },
  };
  return m;
}
