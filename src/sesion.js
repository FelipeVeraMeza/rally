// Una carrera en curso: auto, tramo, reglas, copiloto y grabacion. No dibuja ni suena: avisa con eventos.
import { crearCarrera, SALIDA } from './carrera.js';
import { crearCopiloto } from './copiloto.js';
import { crearDecorado, crearObstaculos } from './decorado.js';
import { crearFicha } from './ficha.js';
import { crearGrabador, tiempoEn } from './grabacion.js';
import { crearConductor, MANEJO, OPCIONES } from './mandos.js';
import { crearPista, ponerEn, situar } from './pista.js';
import { pilotar } from './piloto.js';
import { crearSimulador } from './simulador.js';

export { SALIDA };
export function crearSesion(def, { reglaje = null, ambiente = { lluvia: 0, temperatura: 20 }, densidad = 1 } = {}) {
  const pista = crearPista(def), decorado = crearDecorado(pista, densidad);
  // El portico de largada tambien es un obstaculo.
  const ancho = pista.mitad * 2 + 4.6, postes = [-1, 1].map((s) => ({ x: pista.x[0] + Math.cos(pista.yaw[0]) * (ancho / 2) * s, z: pista.z[0] - Math.sin(pista.yaw[0]) * (ancho / 2) * s, r: 0.3 }));
  const obstaculos = crearObstaculos([...decorado.arboles, ...decorado.rocas, ...decorado.carteles, ...postes]);
  const copiloto = crearCopiloto(pista), grabador = crearGrabador();
  const s = {
    pista, decorado, obstaculos, copiloto, grabador, ambiente, carrera: crearCarrera(pista), auto: null, conductor: null, fantasma: null,
    modo: 'portada', leccion: null, nota: { nota: null, sigue: null, metros: 0 }, stats: null, difFantasma: null, eventos: [], avance: 0,
  };
  let detenido = 0, alReves = 0, vuelo = 0, evalua = null, ultimo = 0;

  s.cambiarAuto = (r) => {
    const i = s.auto?.indice ?? 180;
    s.auto = crearSimulador(pista, crearFicha(r)); s.auto.ambiente = s.ambiente.temperatura; s.conductor = crearConductor(s.auto); ponerEn(s.auto, pista, i);
  };
  // Lleva los daños, el desgaste y el combustible de una etapa a la siguiente.
  s.estadoAuto = () => structuredClone({ danio: s.auto.danio, combustible: s.auto.combustible, masa: s.auto.masa, tempMotor: s.auto.tempMotor, ruedas: s.auto.ruedas.map(({ temp, desgaste, presion, pinchada }) => ({ temp, desgaste, presion, pinchada })) });
  s.heredar = (e) => { const { ruedas, ...resto } = structuredClone(e); Object.assign(s.auto, resto); s.auto.ruedas.forEach((r, i) => Object.assign(r, ruedas[i])); };
  s.cambiarAmbiente = (a) => { s.ambiente = a; pista.lluvia = a.lluvia; s.auto.ambiente = a.temperatura; };
  s.enCarrera = () => s.carrera.estado === 'cuenta' || s.carrera.estado === 'corriendo';

  function limpiar() {
    s.conductor.soltar(); copiloto.reiniciar(); grabador.reiniciar(); s.eventos.length = 0; s.nota = { nota: null, sigue: null, metros: 0 }; s.difFantasma = null;
    s.stats = { metros: 0, fuera: 0, golpes: 0, maxima: 0, vuelo: 0, vueltas: 0 }; detenido = alReves = vuelo = 0;
    for (const c of decorado.carteles) delete c.caido;
  }
  // conservar: en un rally el auto sigue con los daños de la etapa anterior.
  s.largar = ({ record = null, fantasma = null, conservar = false } = {}) => {
    if (!conservar) { s.auto.reparar(); pista.restaurar(); }
    limpiar(); s.modo = 'carrera'; s.leccion = evalua = null; s.fantasma = fantasma; ponerEn(s.auto, pista, SALIDA); s.avance = 0; ultimo = s.auto.indice;
    s.carrera.record = record; s.carrera.iniciar();
  };
  s.iniciarLeccion = (l) => {
    s.auto.reparar(); limpiar(); s.modo = 'leccion'; s.leccion = l; s.fantasma = null; evalua = l.crear(pista); ponerEn(s.auto, pista, l.inicio(pista)); ultimo = s.auto.indice; s.avance = 0;
    s.carrera.record = null; s.carrera.iniciar();
  };
  s.portada = () => { s.modo = 'portada'; s.leccion = evalua = null; s.carrera.estado = 'menu'; };
  s.reaparecer = () => { if (s.carrera.estado !== 'corriendo') return false; ponerEn(s.auto, pista, s.carrera.reaparicion(s.auto.indice)); s.conductor.soltar(); s.carrera.saltado = false; if (s.modo === 'carrera') s.carrera.penalizar(); s.stats.vueltas++; ultimo = s.auto.indice; return true; };
  const avisar = (tipo, extra = {}) => s.eventos.push({ tipo, ...extra });

  // Avanza dt segundos con la orden del jugador. Devuelve los eventos ocurridos.
  s.avanzar = (dt, orden, op, { automatico = false, anticipo = 1 } = {}) => {
    s.eventos.length = 0; if (!(dt > 0)) return s.eventos;
    const { auto, carrera, conductor } = s, jugando = s.enCarrera() && !automatico, cuenta = carrera.estado === 'cuenta', k0 = Math.ceil(carrera.cuenta);
    auto.adherencia = (MANEJO[op?.manejo] ?? MANEJO.real).adherencia;
    conductor.conducir(jugando ? orden : pilotar(auto, pista, s.enCarrera() ? 1 : 0.85), jugando ? op : OPCIONES, dt, obstaculos.cerca(auto.x, auto.z), cuenta);
    situar(auto, pista, dt);
    if (auto.golpe > 2) avisar('golpe', { fuerza: auto.golpe }); if (auto.caida > 1.6) avisar('caida', { fuerza: auto.caida });
    for (const g of auto.golpes.splice(0)) avisar(g.tipo === 'choque' ? 'abolladura' : g.tipo, g);

    if (!s.enCarrera()) { // portada: si el piloto queda atascado, vuelve al camino
      detenido = auto.rapidez < 1 ? detenido + dt : 0;
      if (detenido > 4) { ponerEn(auto, pista, auto.indice); detenido = 0; avisar('salto'); }
      if (auto.combustible < 2) auto.reparar();
      return s.eventos;
    }
    if (cuenta && Math.ceil(carrera.cuenta - dt) < k0 && k0 > 1) avisar('cuenta', { numero: k0 - 1 });
    const evento = s.modo === 'leccion' ? (cuenta ? carrera.avanzar(auto, dt) : ((carrera.tiempo += dt), null)) : carrera.avanzar(auto, dt); if (evento) avisar(evento);
    if (carrera.estado === 'cuenta') return s.eventos;

    // Historial de la carrera
    const paso = pista.mod(auto.indice - ultimo + pista.n / 2) - pista.n / 2, st = s.stats; ultimo = auto.indice; s.avance += paso;
    st.metros += auto.rapidez * dt; st.maxima = Math.max(st.maxima, auto.rapidez); if (!auto.enRuta) st.fuera += dt; if (auto.golpe > 2) st.golpes++;
    vuelo = auto.enSuelo || auto.arribaY < 0.5 ? 0 : vuelo + dt; st.vuelo = Math.max(st.vuelo, vuelo);
    grabador.anotar(carrera.tiempo - carrera.pena, auto, conductor.control, s.avance);
    if (s.fantasma) s.difFantasma = carrera.tiempo - tiempoEn(s.fantasma, s.avance);

    // Sentido contrario: avanza contra el camino por mas de un segundo
    const f = auto.vx * Math.sin(pista.yaw[auto.indice]) + auto.vz * Math.cos(pista.yaw[auto.indice]); const antes = alReves;
    alReves = f < -3 && auto.enRuta && auto.marcha > 0 ? alReves + dt : 0; if (alReves > 1.2 && antes <= 1.2) avisar('contrario');
    s.volcado = auto.arribaY < 0.4 && auto.rapidez < 3;
    if (carrera.estado === 'corriendo') { s.nota = copiloto.mirar(auto.indice, auto.rapidez, anticipo); if (s.nota.canta) avisar('nota', s.nota.canta); }
    if (evalua) { const r = evalua(auto, pista, conductor.control); if (r) { carrera.estado = 'meta'; avisar('leccion', { bien: r === 'ok', motivo: r === 'ok' ? '' : r }); } }
    return s.eventos;
  };
  s.cambiarAuto(reglaje); s.cambiarAmbiente(ambiente); limpiar();
  return s;
}
