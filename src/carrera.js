// Estado de la carrera: cuenta regresiva, controles de paso y tiempos.
export const TRAMOS = 8;
export const SALIDA = -9; // metros antes de la linea
export const PENA = 5;    // segundos por volver al camino

export function crearCarrera(pista, guardado = null) {
  const c = {
    estado: 'menu', cuenta: 0, tiempo: 0, control: 1, saltado: false, pena: 0,
    parciales: [], diferencia: null, record: guardado, mejoro: false,
    lineas: Array.from({ length: TRAMOS }, (_, k) => Math.round((k * pista.n) / TRAMOS)),
  };
  c.iniciar = () => Object.assign(c, {
    estado: 'cuenta', cuenta: 3, tiempo: 0, control: 1, saltado: false, pena: 0, parciales: [], diferencia: null, mejoro: false,
  });
  // Volver al camino cuesta tiempo: si no, convendria mas que manejar bien.
  c.penalizar = () => { if (c.estado === 'corriendo') { c.tiempo += PENA; c.pena += PENA; } };
  // Donde reaparece el auto: si se salto un control, justo antes de el.
  c.reaparicion = (indice) => (c.saltado ? pista.mod(c.lineas[c.control % TRAMOS] - 15) : indice);

  c.avanzar = (auto, dt) => {
    if (c.estado === 'cuenta') {
      c.cuenta -= dt;
      if (c.cuenta <= 0) { c.estado = 'corriendo'; return 'largada'; }
      return null;
    }
    if (c.estado !== 'corriendo') return null;
    c.tiempo += dt;
    const { n } = pista;
    const pasado = pista.mod(auto.indice - c.lineas[c.control % TRAMOS] + n / 2) - n / 2;
    if (pasado >= 0 && pasado < 20 && auto.distancia < pista.mitad + 8) {
      c.parciales.push(c.tiempo);
      const previo = c.record?.parciales?.[c.control - 1];
      c.diferencia = previo == null ? null : c.tiempo - previo;
      c.saltado = false;
      if (c.control === TRAMOS) {
        c.estado = 'meta';
        c.mejoro = !c.record || c.tiempo < c.record.tiempo;
        if (c.mejoro) c.record = { tiempo: c.tiempo, parciales: [...c.parciales] };
        return 'meta';
      }
      c.control++;
      return 'control';
    }
    const antes = c.saltado;
    c.saltado = pasado >= 20 && pasado < n / 2 - 40;
    return c.saltado && !antes ? 'saltado' : null;
  };
  return c;
}
