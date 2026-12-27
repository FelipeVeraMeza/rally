// Une la sesion (reglas y fisica) con el dibujo, el sonido, los controles y los menus.
import * as T from '../lib/three.module.js';
import { conAyudas } from './ajustes.js';
import { crearFantasma, crearModeloAuto } from './auto3d.js';
import { CAMARAS, crearCamaras } from './camaras.js';
import { crearAmbiente } from './clima.js';
import { crearEstela, crearHuellas, crearParticulas } from './efectos.js';
import { duracion, interpolar } from './grabacion.js';
import { idioma, t } from './idioma.js';
import { claveMarca } from './marcas.js';
import { CALIDAD, crearMundo } from './mundo.js';
import { ponerEn } from './pista.js';
import { medalla, referencia } from './rally.js';
import { crearSesion } from './sesion.js';
import { NOMBRES_SUP, SUPERFICIES } from './superficies.js';
import { angulo, limitar } from './util.js';
import { crearVibracion } from './vibracion.js';

const espera = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

export function crearJuego({ $, renderer, ajustes, entrada, hud, sonido, marcas, logros, pantallas, piloto = false }) {
  const camara = new T.PerspectiveCamera(62, 1, 0.1, 1200), cuerpo = new T.Group(), cuerpoF = new T.Group(), modelo = crearModeloAuto(), fantasma = crearFantasma(), vibracion = crearVibracion();
  cuerpo.add(modelo.grupo); cuerpoF.add(fantasma.grupo); cuerpo.rotation.order = 'YXZ';
  let s = null, mundo = null, camaras = null, particulas = null, huellas = null, estela = null, carga = 0, previo = 0, dibujo = 0, bloqueo = 0, vibrando = false, proximaVibracion = 0, atras = false, volcado = false, hablo = '';
  const nitidez = { factor: 1, techo: 1, suma: 0, cuenta: 0, bien: 0, fps: 60, reloj: 0 };
  const j = { estado: 'cargando', eleccion: null, ultima: null, rally: null, repeticion: null, get sesion() { return s; }, get mundo() { return mundo; }, camara, modelo, renderer, nitidez, get huellas() { return huellas; }, get particulas() { return particulas; } };

  const reducido = () => ajustes.movimiento === 'reducido' || (ajustes.movimiento === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  j.reducido = reducido;
  j.poner = (e) => { j.estado = e; document.body.dataset.estado = e; };
  const jugando = () => j.estado === 'jugando';
  j.clave = (e = j.eleccion) => claveMarca(e.def.id, e.clima, e.hora, conAyudas(ajustes), ajustes.manejo);

  // --- Cargar un tramo. Entre pasos se deja dibujar la pantalla de espera.
  j.cargar = async (eleccion, { reglaje, estado = 'menu', heredar = null } = {}) => {
    const mia = ++carga, T0 = performance.now(), pasos = [], marca = (n) => pasos.push([n, Math.round(performance.now() - T0)]);
    j.pasos = pasos; const otro = !s || s.pista.def !== eleccion.def || mundo?.calidad !== ajustes.calidad; j.eleccion = { ...eleccion };
    const amb = crearAmbiente(eleccion.hora, eleccion.clima, eleccion.def.paisaje === 'nevado');
    if (otro) {
      j.poner('cargando'); sonido.callar(); $('espera').textContent = t('Preparando {tramo}…', { tramo: eleccion.def.nombre }); await espera(); if (mia !== carga) return false;
      const nueva = crearSesion(eleccion.def, { reglaje, ambiente: amb, densidad: CALIDAD[ajustes.calidad].densidad }); marca('sesion'); await espera(); if (mia !== carga) return false;
      mundo?.liberar(); s = nueva; mundo = crearMundo(s.pista, s.decorado, renderer, ajustes.calidad); marca('mundo'); mundo.calidad = ajustes.calidad; mundo.escena.add(cuerpo, cuerpoF); camaras = crearCamaras(camara, cuerpo, s.pista); j.camaras = camaras;
      particulas = crearParticulas(mundo.escena); huellas = crearHuellas(mundo.escena, s.pista); estela = crearEstela(particulas, huellas); hud.trazar(s.pista);
    } else { s.cambiarAmbiente(amb); s.cambiarAuto(reglaje); }
    mundo.ambiente(amb); modelo.luces(amb.faros); particulas.mat.uniforms.luz.value = amb.noche ? 0.25 : amb.gotas ? 0.75 : 1;
    if (heredar) s.heredar(heredar); modelo.grupo.position.set(0, -s.auto.ficha.alturaCG, s.auto.centroEjes); fantasma.grupo.position.copy(modelo.grupo.position); cuerpoF.visible = false;
    j.vestir(); j.medir(); camaras.saltar(); if (otro) { mostrarAuto(0.016); marca('luz'); await renderer.compileAsync(mundo.escena, camara); marca('sombreadores'); if (mia !== carga) return false; } nitidez.reloj = -1; j.poner(estado); return true;
  };
  j.vestir = () => { modelo.pintar(ajustes.color, ajustes.dorsal); };

  // --- Empezar, pausar, terminar
  j.largar = ({ conservar = false } = {}) => {
    const clave = j.clave(), rally = !!j.rally; s.auto.danios = ajustes.danios; if (!conservar) { modelo.enderezar(); modelo.lavar(); }
    s.largar({ record: rally ? null : marcas.record(clave), fantasma: rally || !ajustes.fantasma ? null : marcas.fantasma(clave), conservar }); arrancar();
  };
  j.leccion = (l) => { s.auto.danios = false; modelo.enderezar(); s.iniciarLeccion(l); arrancar(); };
  function arrancar() {
    entrada.soltar(); particulas.limpiar(); huellas.limpiar(); hud.limpiar(); camaras.saltar(); volcado = false; j.ultima = null; j.repeticion = null; cuerpo.visible = true; cuerpoF.visible = false; document.activeElement?.blur(); j.poner('jugando');
    hud.avisar('3', 1, true); sonido.pitido(420);
  }
  j.reiniciar = () => { if (j.rally) return; if (s.modo === 'leccion') j.leccion(s.leccion); else j.largar(); };
  j.pausar = (motivo = '') => { if (!jugando()) return; j.poner('pausa'); entrada.soltar(); sonido.callar(); vibrar(false); pantallas().pausa(motivo); };
  j.seguir = () => { if (j.estado !== 'pausa') return; entrada.soltar(); document.activeElement?.blur(); j.poner('jugando'); };
  j.salir = () => { s?.portada(); if (s) { modelo.enderezar(); s.auto.reparar(); ponerEn(s.auto, s.pista, s.auto.indice); camaras.saltar(); } hud.limpiar(); cuerpo.visible = true; cuerpoF.visible = false; j.repeticion = null; j.poner('menu'); };
  j.reaparecer = () => { if (!s.reaparecer()) return; hud.quitarAviso(); huellas.cortar(); camaras.saltar(); if (s.modo === 'carrera') hud.avisar(t('+5 segundos'), 1.4); volcado = false; };

  function terminar() {
    const { carrera, stats, auto, modo } = s, e = j.eleccion, tiempo = carrera.tiempo; bloqueo = performance.now() + 900; entrada.soltar(); sonido.pitido(990, 0.5); vibrar(false);
    const grabacion = { paso: s.grabador.grabacion.paso, n: s.grabador.grabacion.n, datos: s.grabador.grabacion.datos.slice() }, base = referencia(e.def.id, e.clima, s.pista.n, ajustes.manejo), previo = s.fantasma, anterior = j.rally ? null : marcas.record(j.clave());
    const med = e.def.propio ? null : medalla(tiempo, base), puesto = j.rally ? 0 : marcas.agregar(j.clave(), { tiempo, parciales: [...carrera.parciales], nombre: ajustes.piloto, fecha: new Date().toISOString().slice(0, 10) }, carrera.pena ? null : grabacion);
    const nuevos = logros.evento({ tipo: 'meta', tramo: e.def.id, tiempo, medalla: med, golpes: stats.golpes, fuera: stats.fuera, ayudas: conAyudas(ajustes), manual: !ajustes.automatico, clima: e.clima, hora: e.hora, maxima: stats.maxima, vuelo: stats.vuelo, metros: stats.metros, pinchadas: auto.ruedas.filter((r) => r.pinchada).length, propio: !!e.def.propio });
    j.ultima = { tiempo, pena: carrera.pena, parciales: [...carrera.parciales], anterior, puesto, medalla: med, base, grabacion, previo, stats: { ...stats }, nuevos }; void modo;
    if (j.rally) j.rally.anotar(tiempo); hud.limpiar(); j.poner('meta'); camaras.saltar(); pantallas().meta(j.ultima);
  }

  function atender(e) {
    if (e.tipo === 'cuenta') { hud.avisar(String(e.numero), 1, true); sonido.pitido(420); }
    else if (e.tipo === 'largada') { hud.avisar(t('¡Ya!'), 0.8, true); sonido.pitido(880, 0.4); if (s.leccion) hud.subtitular(t(s.leccion.texto)); }
    else if (e.tipo === 'control') { sonido.pitido(660, 0.12); hud.marcar(s.carrera.diferencia); if (hud.avisoFijo) hud.quitarAviso(); }
    else if (e.tipo === 'saltado') hud.avisar(t('Te saltaste un tramo. Presiona {boton} para volver.', { boton: t(entrada.nombre('reaparecer')) }), 1e9);
    else if (e.tipo === 'contrario') hud.avisar(t('Vas en sentido contrario'), 2.5);
    else if (e.tipo === 'pinchazo') hud.avisar(t('Rueda pinchada'), 2.5);
    else if (e.tipo === 'golpe') { sonido.golpe(e.fuerza); camaras.sacudir(limitar(e.fuerza / 25, 0, 0.5)); }
    else if (e.tipo === 'caida') { sonido.golpe(e.fuerza * 1.2); camaras.sacudir(limitar(e.fuerza / 30, 0, 0.3)); }
    else if (e.tipo === 'cartel') sonido.golpe(3.5);
    else if (e.tipo === 'choque' || e.tipo === 'abolladura') modelo.abollar(e.x, e.z, e.fuerza);
    else if (e.tipo === 'salto') { camaras.saltar(); huellas.cortar(); }
    else if (e.tipo === 'nota' && ajustes.copiloto) { hablo = e.voz; sonido.hablar(e.voz, idioma()); hud.subtitular(e.texto); }
    else if (e.tipo === 'meta') terminar();
    else if (e.tipo === 'leccion') { sonido.pitido(e.bien ? 990 : 220, 0.4); vibrar(false); bloqueo = performance.now() + 700; hud.limpiar(); j.poner('meta'); camaras.saltar(); pantallas().finLeccion(s.leccion, e); }
  }
  j.puedeAceptar = () => performance.now() > bloqueo;

  let enAgua = false;
  function simular(dt) {
    const orden = entrada.leer(); atras = !!orden.atras;
    for (const e of [...s.avanzar(dt, orden, ajustes, { automatico: piloto, anticipo: ajustes.anticipo })]) atender(e);
    const { auto } = s; estela(auto, dt, s.ambiente.lluvia); particulas.avanzar(dt);
    const agua = auto.ruedas.some((r) => r.agua > 0.05) && auto.rapidez > 4; if (agua && !enAgua) sonido.agua(); enAgua = agua;
    const tipo = SUPERFICIES[NOMBRES_SUP[auto.ruedas[2].tipo]]; if (jugando()) modelo.ensuciar(dt * auto.rapidez * (NOMBRES_SUP[auto.ruedas[2].tipo] === 'asfalto' ? 0 : 0.00022) * (agua ? 5 : 1), tipo?.polvo);
    if (jugando() && s.carrera.estado === 'corriendo') { if (s.volcado && !volcado) hud.avisar(t('Volcaste. Presiona {boton} para seguir.', { boton: t(entrada.nombre('reaparecer')) }), 1e9); else if (!s.volcado && volcado && hud.avisoFijo) hud.quitarAviso(); volcado = s.volcado; }
  }

  // --- Dibujo del auto, del fantasma y de la repeticion
  function mostrarAuto(dt) {
    const { auto, conductor } = s; cuerpo.position.set(auto.px, auto.py, auto.pz); cuerpo.quaternion.fromArray(auto.q);
    auto.ruedas.forEach((r, i) => { modelo.ejes[i].position.y = auto.ficha.alturaCG + r.altoCubo + r.sus; modelo.ejes[i].rotation.y = r.giro; modelo.ruedas[i].rotation.x += limitar(r.w * dt, -1.2, 1.2); modelo.ruedas[i].scale.set(1, r.pinchada ? 0.86 : 1, r.pinchada ? 0.95 : 1); });
    modelo.luzFreno.emissiveIntensity = conductor.control.freno > 0.05 && auto.marcha > 0 ? 3 : s.ambiente.faros ? 0.7 : 0.15; modelo.volante.rotation.z = -auto.volante * 8; modelo.calor.emissiveIntensity = limitar((auto.tempFreno[0] - 380) / 260, 0, 1.6);
  }
  const doble = { q: [0, 0, 0, 1] };
  function mostrarGrabado(g, tiempo, m, c, dt) {
    const o = interpolar(g, tiempo, doble); c.position.set(o.x, o.y, o.z); c.quaternion.fromArray(o.q); m.ejes.forEach((e, i) => { e.rotation.y = i < 2 ? o.volante : 0; m.ruedas[i].rotation.x += limitar((o.rapidez / 0.325) * dt, -1.2, 1.2); }); m.volante.rotation.z = -o.volante * 8; return o;
  }

  // --- Repeticion: mismo auto movido por la grabacion
  const actor = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, adelante: 0, rapidez: 0, indice: 0, px: 0, py: 0, pz: 0, enRuta: true, tempMotor: 85, ruedas: [], q: [0, 0, 0, 1] };
  j.repetir = () => { if (!j.ultima) return; j.repeticion = { t: 0, ritmo: 1, vista: 'tv', pausa: false, vuelta: null }; particulas.limpiar(); huellas.limpiar(); camaras.saltar(); hud.limpiar(); document.activeElement?.blur(); j.poner('repeticion'); pantallas().repeticion(); };
  j.dejarRepeticion = () => { j.repeticion = null; camaras.saltar(); j.poner('meta'); pantallas().meta(j.ultima); };
  function pasoRepeticion(dt) {
    const R = j.repeticion, g = j.ultima.grabacion, paso = R.pausa ? 0 : dt * R.ritmo; R.t = (R.t + paso) % duracion(g); const o = mostrarGrabado(g, R.t, modelo, cuerpo, paso), antes = [actor.x, actor.z];
    const up = new T.Vector3(0, 1, 0).applyQuaternion(cuerpo.quaternion), F = new T.Vector3(0, 0, 1).applyQuaternion(cuerpo.quaternion), h = s.auto.ficha.alturaCG; Object.assign(actor, { px: o.x, py: o.y, pz: o.z, x: o.x - up.x * h, y: o.y - up.y * h, z: o.z - up.z * h, yaw: Math.atan2(F.x, F.z), rapidez: o.rapidez, adelante: o.rapidez });
    if (paso > 0) { actor.vx = (actor.x - antes[0]) / paso; actor.vz = (actor.z - antes[1]) / paso; if (Math.hypot(actor.vx, actor.vz) > 90) actor.vx = actor.vz = 0; } actor.indice = s.pista.ubicar(actor.x, actor.z, actor.indice).indice;
    // Ruedas de la grabacion: resbalan lo que el auto se mueve de costado
    const lado = Math.abs(angulo(Math.atan2(actor.vx, actor.vz) - actor.yaw)), desliza = actor.rapidez > 3 && lado < 1.6 ? Math.sin(lado) * actor.rapidez : 0; actor.ruedas = s.auto.ruedas.map((r) => { const p = new T.Vector3(r.x, r.altoCubo - 0.32, r.z).applyQuaternion(cuerpo.quaternion).add(cuerpo.position), y = s.pista.altura(p.x, p.z); return { i: r.i, eje: r.eje, toca: p.y - y < 0.18, px: p.x, py: y, pz: p.z, patina: desliza, tipo: s.pista.tipo[actor.indice], agua: s.pista.agua[actor.indice] > 0 ? 0.1 : 0 }; });
    actor.enRuta = Math.abs(s.pista.lejania(actor.x, actor.z)) < s.pista.mitad + 2; if (paso > 0) { estela(actor, paso, s.ambiente.lluvia); particulas.avanzar(paso); } modelo.luzFreno.emissiveIntensity = o.freno > 0.05 ? 3 : 0.15;
    sonido.actualizar({ ...actor, motor: { rpm: o.rpm, turbo: o.gas * 0.7, cortado: false }, marcha: o.marcha, ficha: s.auto.ficha }, o.gas, !R.pausa, s.ambiente.lluvia, dt); $('tiempoRep').textContent = `${R.t.toFixed(1)} s · ×${R.ritmo}`;
    if (R.vista === 'tv') camaras.television(actor, dt, R.t); else camaras.jugar(actor, dt, { vista: R.vista, atras: false, campo: ajustes.campo, sacudir: false, calmo: reducido() });
  }

  // --- Foto
  j.foto = () => { j.poner('foto'); pantallas().foto(); };
  j.guardarFoto = () => new Promise((r) => { renderer.render(mundo.escena, camara); renderer.domElement.toBlob((b) => { if (b) j.descargar(b, 'rally.png'); r(b); }, 'image/png'); });
  j.descargar = (blob, nombre) => { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };

  // --- Acciones de teclado, mando y pantalla tactil durante el juego
  j.accion = (que) => {
    if (j.estado === 'repeticion') { const R = j.repeticion; if (que === 'camara') { const v = ['tv', ...CAMARAS]; R.vista = v[(v.indexOf(R.vista) + 1) % v.length]; camaras.saltar(); } else if (que === 'aceptar' || que === 'mano') R.pausa = !R.pausa; else if (que === 'izquierda' || que === 'derecha') R.ritmo = [0.25, 0.5, 1, 2, 4][limitar([0.25, 0.5, 1, 2, 4].indexOf(R.ritmo) + (que === 'derecha' ? 1 : -1), 0, 4)]; else if (que === 'volver' || que === 'pausa') j.dejarRepeticion(); return true; }
    if (j.estado === 'foto') { if (que === 'izquierda' || que === 'derecha') camaras.girar(que === 'derecha' ? 0.12 : -0.12); else if (que === 'aceptar') j.guardarFoto(); else if (que === 'volver' || que === 'pausa') { camaras.saltar(); j.poner('pausa'); pantallas().pausa(); } return true; }
    if (que === 'sonido') { hud.avisar(t(sonido.alternar() ? 'Sonido apagado' : 'Sonido activado'), 1.2); return true; }
    if (que === 'pausa') { if (jugando()) j.pausar(); else if (j.estado === 'pausa') j.seguir(); else return false; return true; }
    if (!jugando()) return false;
    if (que === 'subir' || que === 'bajar') { if (!ajustes.automatico) s.auto.cambiar(s.auto.marcha + (que === 'subir' ? 1 : -1)); }
    else if (que === 'reaparecer') j.reaparecer(); else if (que === 'reiniciar') j.reiniciar();
    else if (que === 'camara') { ajustes.camara = CAMARAS[(CAMARAS.indexOf(ajustes.camara) + 1) % CAMARAS.length]; camaras.saltar(); pantallas().guardar(); }
    else if (que === 'telemetria') { ajustes.telemetria = !ajustes.telemetria; pantallas().guardar(); } else return false;
    return true;
  };

  // --- Pantalla y rendimiento
  j.medir = () => {
    const Q = CALIDAD[ajustes.calidad]; renderer.setPixelRatio(Math.max(0.5, Math.min(devicePixelRatio, Q.pixeles) * (ajustes.automatica ? nitidez.factor : 1))); renderer.setSize(innerWidth, innerHeight, false); camara.aspect = innerWidth / Math.max(1, innerHeight); camara.updateProjectionMatrix();
    if (particulas) particulas.mat.uniforms.alto.value = renderer.domElement.height * 0.8; document.documentElement.style.setProperty('--hud', ajustes.tamano);
  };
  // Si el computador no alcanza, baja la nitidez de a poco; si sobra, la recupera.
  function cuidarRendimiento(ms) {
    nitidez.suma += ms; nitidez.cuenta++; nitidez.reloj += ms / 1000; if (nitidez.reloj < 1) return; const media = nitidez.suma / nitidez.cuenta; nitidez.fps = Math.round(1000 / media); nitidez.suma = nitidez.cuenta = nitidez.reloj = 0;
    if (!ajustes.automatica || !jugando() || document.hidden) return; const meta = ajustes.cuadros === '30' ? 40 : 21;
    if (media > meta && nitidez.factor > 0.55) { nitidez.techo = Math.max(0.55, nitidez.factor * 0.95); nitidez.factor = Math.max(0.55, nitidez.factor * 0.86); nitidez.bien = 0; j.medir(); } else if (media < meta * 0.86 && nitidez.factor < nitidez.techo && ++nitidez.bien > 8) { nitidez.factor = Math.min(nitidez.techo, nitidez.factor * 1.06); nitidez.bien = 0; j.medir(); }
  }
  function vibrar(si) { if (!si) { if (vibrando) entrada.vibrar(0, 0); vibrando = false; } }

  j.cuadro = (ahora) => {
    const minimo = { libre: 0, 60: 1000 / 60, 30: 1000 / 30 }[ajustes.cuadros]; if (minimo && ahora - previo < minimo - 1.5) return;
    const ms = ahora - previo, dt = limitar(ms / 1000, 0, 0.05); previo = ahora; entrada.sondear(); if (!s || j.estado === 'cargando') return;
    if (ms < 500) cuidarRendimiento(ms); const quieto = j.estado === 'pausa' || j.estado === 'foto', t0 = performance.now();
    if (j.estado === 'repeticion') pasoRepeticion(dt);
    else {
      if (!quieto) simular(dt); if (j.estado === 'cargando') return; mostrarAuto(quieto ? 0 : dt);
      const f = jugando() && s.fantasma && s.carrera.estado === 'corriendo' && s.carrera.tiempo < duracion(s.fantasma) ? mostrarGrabado(s.fantasma, s.carrera.tiempo, fantasma, cuerpoF, dt) : null; cuerpoF.visible = !!f && Math.hypot(f.x - s.auto.px, f.z - s.auto.pz) > 2.5;
      if (j.estado === 'foto') camaras.rodear(s.auto, dt, 0, true); else if (jugando()) camaras.jugar(s.auto, dt, { vista: ajustes.camara, atras, campo: ajustes.campo, sacudir: ajustes.sacudida && !reducido(), calmo: reducido() }); else if (j.estado !== 'pausa') camaras.rodear(s.auto, reducido() ? 0 : dt, innerWidth > 900 ? ($('panel').className ? 2.9 : 1.7) : 0);
      if (jugando()) hud.actualizar(s, dt, f, `${nitidez.fps} fps`); sonido.actualizar(s.auto, s.conductor.control.gas, jugando(), s.ambiente.lluvia, dt);
      const siente = ajustes.vibracion > 0 && jugando() && s.carrera.estado === 'corriendo' && entrada.tipo() !== 'teclado', v = vibracion(s.auto, dt); if (siente && ahora > proximaVibracion) { entrada.vibrar(v.fuerte * ajustes.vibracion, v.debil * ajustes.vibracion); proximaVibracion = ahora + 70; vibrando = true; } else if (!siente) vibrar(false);
    }
    modelo.dentro.visible = true; mundo.seguir(cuerpo.position, camara, cuerpo, quieto ? 0 : dt, j.estado === 'repeticion' ? actor : s.auto); renderer.render(mundo.escena, camara); dibujo = performance.now() - t0;
  };
  Object.defineProperty(j, 'costo', { get: () => dibujo }); Object.defineProperty(j, 'dicho', { get: () => hablo });
  // Para pruebas: adelanta la carrera sin esperar en tiempo real.
  j.adelantar = (seg) => { for (let i = 0; i < seg * 60 && (jugando() || j.estado === 'menu'); i++) simular(1 / 60); camaras.saltar(); };
  return j;
}
