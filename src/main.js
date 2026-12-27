import * as T from '../lib/three.module.js';
import { crearPista, ponerEn, situar } from './pista.js';
import { crearDecorado, crearObstaculos } from './decorado.js';
import { crearSimulador } from './simulador.js';
import { crearConductor, OPCIONES } from './mandos.js';
import { crearEntrada } from './entrada.js';
import { crearVibracion } from './vibracion.js';
import { crearTelemetria } from './telemetria.js';
import { crearCarrera, SALIDA } from './carrera.js';
import { pilotar } from './piloto.js';
import { crearMundo, COLOR_NIEBLA } from './mundo.js';
import { crearModeloAuto } from './auto3d.js';
import { crearPolvo } from './polvo.js';
import { crearSonido } from './sonido.js';
import { angulo, formatoTiempo, limitar, mezclar } from './util.js';

const $ = (id) => document.getElementById(id);
const piloto = new URLSearchParams(location.search).has('piloto'); // ?piloto: maneja solo

function fallar(e) {
  console.error(e);
  $('texto').textContent = 'No se pudo iniciar el juego. Actualiza el navegador y revisa que tenga activada la aceleración por hardware.';
}

try { iniciar(); } catch (e) { fallar(e); }

function iniciar() {
  const renderer = new T.WebGLRenderer({ canvas: $('juego'), antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.setClearColor(COLOR_NIEBLA);

  const pista = crearPista(), decorado = crearDecorado(pista);
  const mundo = crearMundo(pista, decorado, renderer);
  const obstaculos = crearObstaculos([...decorado.arboles, ...decorado.rocas, ...mundo.postes]);
  const modelo = crearModeloAuto(), cuerpo = new T.Group(); cuerpo.add(modelo.grupo); mundo.escena.add(cuerpo);
  const polvo = crearPolvo(mundo.escena), sonido = crearSonido();
  const camara = new T.PerspectiveCamera(62, 1, 0.1, 1200);
  const auto = crearSimulador(pista), conductor = crearConductor(auto), ficha = auto.ficha;
  // El modelo tiene su origen en el suelo, entre los ejes; el simulador, en el centro de gravedad.
  modelo.grupo.position.set(0, -ficha.alturaCG, auto.centroEjes);
  const telemetria = crearTelemetria($('telemetria'));

  // --- Ajustes
  const CLAVE_AJUSTES = 'rally.ajustes', ajustes = { ...OPCIONES, telemetria: true, vibracion: true };
  try { const g = JSON.parse(localStorage.getItem(CLAVE_AJUSTES)); for (const k in ajustes) if (typeof g?.[k] === 'boolean') ajustes[k] = g[k]; } catch { /* valores iniciales */ }

  // --- Record guardado en este navegador, uno con ayudas y otro sin ellas.
  const clave = () => `rally.sim1.${pista.n}.${ajustes.ayudas ? 'ayudas' : 'libre'}`;
  const leer = () => { try { const r = JSON.parse(localStorage.getItem(clave())); return r?.tiempo > 0 && Array.isArray(r.parciales) ? r : null; } catch { return null; } };
  const guardar = (r) => { try { localStorage.setItem(clave(), JSON.stringify(r)); } catch { /* sin almacenamiento */ } };
  const carrera = crearCarrera(pista, leer());

  // --- Controles
  let pausa = false, camaraInterior = false;
  const enCarrera = () => carrera.estado === 'cuenta' || carrera.estado === 'corriendo';
  const entrada = crearEntrada({
    manejando: () => enCarrera() && !pausa,
    accion(que) {
      const maneja = enCarrera() && !pausa;
      if (que === 'subir' || que === 'bajar') { if (maneja && !ajustes.automatico) auto.cambiar(auto.marcha + (que === 'subir' ? 1 : -1)); }
      else if (que === 'reaparecer') { if (carrera.estado === 'corriendo' && !pausa) reaparecer(); }
      else if (que === 'camara') camaraInterior = !camaraInterior;
      else if (que === 'sonido') avisar(sonido.alternar() ? 'Sonido apagado' : 'Sonido activado', 1.2);
      else if (que === 'telemetria') { ajustes.telemetria = !ajustes.telemetria; guardarAjustes(); }
      else if (que === 'pausa') { if (enCarrera()) pausar(!pausa); }
      else if (que === 'aceptar') { if (!maneja) (document.activeElement?.closest?.('#panel button') ?? $('jugar')).click(); }
      else if (que === 'abajo' && maneja) avisar(sonido.alternar() ? 'Sonido apagado' : 'Sonido activado', 1.2);
      else if ((que === 'arriba' || que === 'abajo') && !maneja) moverFoco(que === 'abajo' ? 1 : -1);
    },
    conexion(hay, nombre, sirve) {
      if (hay && !sirve) avisar('El navegador no reconoce este mando. Prueba con Edge o Chrome.', 5);
      else if (hay) avisar(`${nombre} conectado`, 2);
      else if (sirve && enCarrera() && !pausa && !piloto) { pausar(true); $('texto').textContent = `Se desconectó el mando. Conéctalo de nuevo o sigue con el teclado. Llevas ${formatoTiempo(carrera.tiempo)}.`; }
    },
  });
  function moverFoco(paso) {
    const l = [...document.querySelectorAll('#panel button')].filter((b) => !b.disabled && b.offsetParent), i = l.indexOf(document.activeElement);
    l[(i + paso + l.length) % l.length]?.focus();
  }
  // Lista de controles del menu, segun lo que el jugador tenga en las manos.
  let tipoMostrado = '';
  function mostrarControles() {
    tipoMostrado = entrada.tipo(); const n = entrada.nombre, tecla = tipoMostrado === 'teclado';
    const filas = [
      ...(tecla ? [['↑ ↓ ← →', 'o WASD: manejar']] : [[`${n('gas')}, ${n('freno')}`, 'acelerar y frenar'], [n('giro'), 'doblar']]),
      [n('mano'), 'freno de mano, para derrapar'], [`${n('subir')}, ${n('bajar')}`, 'subir y bajar cambio'], [n('reaparecer'), 'volver al camino'],
      [n('camara'), 'cambiar cámara'], [n('telemetria'), 'telemetría'], [n('sonido'), 'silenciar'], [n('pausa'), 'pausa'],
    ];
    $('teclas').replaceChildren(...filas.map(([a, b]) => { const d = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; d.append(x, y); return d; }));
    $('vibracion').hidden = tecla;
  }
  function guardarAjustes() {
    try { localStorage.setItem(CLAVE_AJUSTES, JSON.stringify(ajustes)); } catch { /* sin almacenamiento */ }
    $('ayudas').textContent = `Ayudas: ${ajustes.ayudas ? 'sí' : 'no'}`; $('cambios').textContent = `Cambios: ${ajustes.automatico ? 'automáticos' : 'manuales'}`;
    $('vibracion').textContent = `Vibración: ${ajustes.vibracion ? 'sí' : 'no'}`; $('telemetria').hidden = !ajustes.telemetria;
  }
  // Las ayudas no se cambian a mitad de carrera: el récord se guarda por separado.
  $('ayudas').addEventListener('click', () => { ajustes.ayudas = !ajustes.ayudas; guardarAjustes(); carrera.record = leer(); if (carrera.estado !== 'meta') { pantalla(); $('ayudas').focus(); } });
  $('cambios').addEventListener('click', () => { ajustes.automatico = !ajustes.automatico; guardarAjustes(); });
  $('vibracion').addEventListener('click', () => { ajustes.vibracion = !ajustes.vibracion; guardarAjustes(); if (ajustes.vibracion) entrada.vibrar(0.5, 0.5); });
  addEventListener('blur', () => { entrada.soltar(); if (enCarrera() && !piloto) pausar(true); });
  let bloqueo = 0; // evita reiniciar sin querer al cruzar la meta con el freno de mano apretado
  $('jugar').addEventListener('click', () => { if (performance.now() < bloqueo) return; sonido.iniciar(); if (pausa) pausar(false); else largar(); });

  function largar() {
    pausa = false; entrada.soltar(); conductor.soltar(); polvo.limpiar(); ponerEn(auto, pista, SALIDA); carrera.iniciar();
    ultimaNota = null; ultimaCuenta = 0; aviso.hasta = 0; $('aviso').textContent = '';
    $('jugar').blur(); saltoCamara = true; pantalla();
  }
  function reaparecer() { ponerEn(auto, pista, carrera.reaparicion(auto.indice)); conductor.soltar(); carrera.saltado = false; polvo.limpiar(); saltoCamara = true; aviso.hasta = 0; }
  function pausar(si) { pausa = si; entrada.soltar(); if (si) sonido.callar(); pantalla(); }

  function pantalla() {
    document.body.dataset.estado = pausa ? 'pausa' : carrera.estado;
    if (enCarrera() && !pausa) return;
    const r = carrera.record; let titulo = 'Rally', texto, boton = 'Largar', lista = [];
    if (pausa) { titulo = 'Pausa'; texto = `Llevas ${formatoTiempo(carrera.tiempo)}.`; boton = 'Seguir'; }
    else if (carrera.estado === 'meta') {
      titulo = formatoTiempo(carrera.tiempo); boton = 'Correr de nuevo';
      texto = carrera.mejoro ? 'Nuevo récord. Ese es el tiempo que tienes que bajar ahora.' : `Quedaste a ${(carrera.tiempo - r.tiempo).toFixed(2)} s de tu récord, ${formatoTiempo(r.tiempo)}.`;
      lista = carrera.parciales.map((t, i, a) => [`Tramo ${i + 1}`, formatoTiempo(t - (a[i - 1] ?? 0))]);
    } else texto = r ? `Una vuelta de ripio contra el reloj. Tu récord ${ajustes.ayudas ? 'con' : 'sin'} ayudas es ${formatoTiempo(r.tiempo)}.` : 'Una vuelta de ripio en un auto de rally de 1.420 kg. Frena antes de la curva: con las ruedas bloqueadas no dobla. El copiloto avisa las curvas, de 1 (muy cerrada) a 5 (casi recta).';
    $('titulo').textContent = titulo; $('texto').textContent = texto; $('jugar').textContent = boton; $('jugar').disabled = false;
    $('resultados').hidden = !lista.length; $('teclas').hidden = lista.length > 0; $('ajustes').hidden = lista.length > 0; $('ayudas').disabled = pausa;
    $('resultados').replaceChildren(...lista.map((f) => { const li = document.createElement('li'); li.append(...f.map((t) => { const s = document.createElement('span'); s.textContent = t; return s; })); return li; }));
    $('jugar').focus({ preventScroll: true });
  }

  // --- Avisos y notas del copiloto
  const aviso = { hasta: 0 }; let reloj = 0, ultimaNota = null, ultimaCuenta = 0;
  function avisar(texto, dura, grande = false) { $('aviso').textContent = texto; $('aviso').className = grande ? 'grande' : ''; aviso.hasta = reloj + dura; }
  const FLECHAS = { 1: 'M35 88V42Q35 22 55 22Q74 22 74 42V62M60 50L74 66L88 50', 2: 'M28 88V46Q28 34 40 34H80M64 18L82 34L64 50', 3: 'M30 88V62Q30 52 38 45L72 18M50 16L74 16L72 40', 4: 'M36 88V60Q36 50 42 42L64 14M44 20L65 13L70 34', 5: 'M42 88V56Q42 46 46 38L58 14M40 26L58 13L68 33' };
  function notaActual() {
    const antes = 22 + auto.rapidez * 2.5; let mejor = null, d = Infinity;
    for (const q of pista.notas) {
      const falta = pista.mod(q.indice - auto.indice + pista.n / 2) - pista.n / 2;
      if (falta > -q.largo * 0.55 && falta < antes && falta < d) { mejor = q; d = falta; }
    }
    return mejor;
  }

  // --- Simulacion
  function simular(dt) {
    reloj += dt;
    if (carrera.estado === 'cuenta') {
      const k = Math.ceil(carrera.cuenta);
      if (k !== ultimaCuenta && k > 0) { ultimaCuenta = k; avisar(String(k), 1, true); sonido.pitido(420); }
    }
    const cuenta = carrera.estado === 'cuenta', leido = entrada.leer();
    const orden = enCarrera() && !piloto ? leido : pilotar(auto, pista, enCarrera() ? 1 : 0.85);
    // En la portada y en la meta maneja el piloto, siempre con ayudas.
    conductor.conducir(orden, enCarrera() && !piloto ? ajustes : OPCIONES, dt, obstaculos.cerca(auto.x, auto.z), cuenta);
    situar(auto, pista);
    detenido = auto.rapidez < 1 && !cuenta ? detenido + dt : 0;
    if (!enCarrera() && detenido > 4) { ponerEn(auto, pista, auto.indice); detenido = 0; saltoCamara = true; }
    const volcado = auto.arribaY < 0.4 && auto.rapidez < 3;
    if (volcado && carrera.estado === 'corriendo' && aviso.hasta < 1e8) { avisar(`Volcaste. Presiona ${entrada.nombre('reaparecer')} para seguir.`, 1e9); aviso.volcado = true; }
    else if (!volcado && aviso.volcado) { aviso.hasta = 0; aviso.volcado = false; }
    const evento = carrera.avanzar(auto, dt);
    if (evento === 'largada') { avisar('¡Ya!', 0.8, true); sonido.pitido(880, 0.4); }
    if (evento === 'control') { sonido.pitido(660, 0.12); marcaHasta = reloj + 3.5; }
    if (evento === 'saltado') avisar(`Te saltaste un tramo. Presiona ${entrada.nombre('reaparecer')} para volver.`, 1e9);
    if (evento !== 'saltado' && aviso.hasta > 1e8 && !carrera.saltado && !aviso.volcado) aviso.hasta = 0;
    if (evento === 'meta') { if (carrera.mejoro) guardar(carrera.record); sonido.pitido(990, 0.5); sonido.callar(); entrada.soltar(); $('aviso').textContent = ''; bloqueo = performance.now() + 900; pantalla(); }
    if (auto.golpe > 2) { sonido.golpe(auto.golpe); sacudida = Math.min(0.5, auto.golpe / 25); }
    if (auto.caida > 1.2 && reloj > proximoGolpe) { sonido.golpe(auto.caida * 2); sacudida = Math.max(sacudida, Math.min(0.12, auto.caida / 40)); proximoGolpe = reloj + 0.15; }

    if (carrera.estado === 'corriendo') {
      const q = notaActual();
      if (q !== ultimaNota) {
        ultimaNota = q;
        if (q) sonido.hablar(`${q.derecha ? 'Derecha' : 'Izquierda'} ${['', 'uno', 'dos', 'tres', 'cuatro', 'cinco'][q.grado]}`);
      }
    }
    // Polvo
    for (const r of auto.ruedas) {
      if (!r.toca || auto.rapidez + r.patina < 4) continue;
      // Cada rueda levanta tierra segun cuanto resbala.
      const roce = limitar(r.patina / 9, 0, 1), f = (limitar(auto.rapidez / 60, 0, 0.45) + roce * 0.5) * (auto.enRuta ? 1 : 0.4);
      polvoRueda[r.i] += dt * (r.eje ? 14 + auto.rapidez * 0.4 + roce * 55 : 5 + roce * 45);
      while (polvoRueda[r.i] > 1) { polvoRueda[r.i]--; polvo.emitir(r.px, r.py, r.pz, auto.vx, auto.vz, f); }
    }
    polvo.avanzar(dt);
  }

  // --- Dibujo
  let sacudida = 0, detenido = 0, proximoGolpe = 0, marcaHasta = 0, saltoCamara = true, orbita = 0;
  const polvoRueda = [0, 0, 0, 0], mira = new T.Vector3(), deseada = new T.Vector3(), arriba = new T.Vector3();
  let rumbo = 0;

  function mostrarAuto(dt) {
    cuerpo.position.set(auto.px, auto.py, auto.pz); cuerpo.quaternion.fromArray(auto.q);
    auto.ruedas.forEach((r, i) => {
      modelo.ejes[i].position.y = ficha.alturaCG + r.altoCubo + r.sus; modelo.ejes[i].rotation.y = r.giro;
      modelo.ruedas[i].rotation.x += limitar(r.w * dt, -1.2, 1.2);
    });
    modelo.luzFreno.emissiveIntensity = conductor.control.freno > 0.05 && auto.marcha > 0 ? 2.4 : 0.15;
  }

  function moverCamara(dt) {
    camara.up.set(0, 1, 0);
    const enPortada = !enCarrera(); let fov = 60 + limitar(auto.rapidez / 50, 0, 1) * 17;
    if (enPortada) {
      orbita += dt * 0.14; fov = 48;
      const a = auto.yaw + 2.5 + Math.sin(orbita) * 0.7;
      deseada.set(auto.x + Math.sin(a) * 8.5, auto.y + 2.7, auto.z + Math.cos(a) * 8.5);
      // El auto queda a la derecha del panel.
      const corre = innerWidth > 900 ? 1.9 : 0;
      mira.set(auto.x - Math.cos(a) * corre, auto.y + 0.9, auto.z + Math.sin(a) * corre);
      camara.position.lerp(deseada, saltoCamara ? 1 : 1 - Math.exp(-7 * dt));
    } else {
      // Sigue un poco el derrape: mira entre el morro y la direccion real.
      const dir = auto.adelante > 5 ? auto.yaw + angulo(Math.atan2(auto.vx, auto.vz) - auto.yaw) * 0.45 : auto.yaw;
      rumbo = saltoCamara ? dir : rumbo + angulo(dir - rumbo) * (1 - Math.exp(-6.5 * dt));
      if (camaraInterior) {
        // Va atornillada al auto: se siente el cabeceo y el balanceo reales.
        cuerpo.updateMatrixWorld(); camara.position.copy(cuerpo.localToWorld(deseada.set(0, 0.84, 0.62))); cuerpo.localToWorld(mira.set(0, 0.7, 20));
        camara.up.copy(arriba.set(0, 1, 0).applyQuaternion(cuerpo.quaternion));
      } else {
        const lejos = 5.7 + auto.rapidez * 0.022;
        camara.position.set(auto.x - Math.sin(rumbo) * lejos, mezclar(saltoCamara ? auto.y + 2.35 : camara.position.y, auto.y + 2.35, 1 - Math.exp(-9 * dt)), auto.z - Math.cos(rumbo) * lejos);
        mira.set(auto.x + Math.sin(rumbo) * 5, auto.y + 1.1, auto.z + Math.cos(rumbo) * 5);
      }
    }
    camara.position.y = Math.max(camara.position.y, pista.altura(camara.position.x, camara.position.z) + 0.8);
    sacudida *= Math.exp(-7 * dt);
    if (sacudida > 0.01) camara.position.add(deseada.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(sacudida));
    camara.fov = saltoCamara ? fov : mezclar(camara.fov, fov, 1 - Math.exp(-4 * dt));
    camara.updateProjectionMatrix(); camara.lookAt(mira); saltoCamara = false;
  }

  // --- Mapa
  const mg = $('mapa').getContext('2d'), fondo = document.createElement('canvas'); fondo.width = fondo.height = 360;
  const px = (x) => 180 - x * 0.62, pz = (z) => 180 - z * 0.62; // z hacia arriba, sin espejar
  {
    const g = fondo.getContext('2d'); g.lineJoin = 'round';
    for (const [w, c] of [[15, 'rgba(21,24,28,.75)'], [7, '#f4f1e8']]) {
      g.beginPath(); for (let i = 0; i < pista.n; i += 4) g.lineTo(px(pista.x[i]), pz(pista.z[i]));
      g.closePath(); g.lineWidth = w; g.strokeStyle = c; g.stroke();
    }
    g.fillStyle = '#1d4fd8'; g.beginPath(); g.arc(px(pista.x[0]), pz(pista.z[0]), 9, 0, 7); g.fill();
  }

  function mostrarHud() {
    $('tiempo').textContent = formatoTiempo(carrera.tiempo);
    $('velocidad').textContent = Math.round(auto.rapidez * 3.6); $('marcha').textContent = auto.marcha < 0 ? 'R' : auto.marcha || 'N';
    const vueltas = limitar(auto.motor.rpm / ficha.motor.corte, 0, 1); $('vueltas').firstElementChild.style.transform = `scaleX(${vueltas})`; $('vueltas').className = auto.motor.rpm > 7200 ? 'corte' : auto.motor.rpm > 6400 ? 'alto' : '';
    if (ajustes.telemetria) telemetria(auto, conductor.control);
    $('mejor').textContent = carrera.record ? `Récord ${formatoTiempo(carrera.record.tiempo)}` : '';
    const d = reloj < marcaHasta ? carrera.diferencia : null;
    $('diferencia').textContent = d == null ? '' : `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}`; $('diferencia').className = d < 0 ? 'bien' : 'mal';
    const q = ultimaNota; $('nota').hidden = !q || carrera.estado !== 'corriendo';
    if (q) {
      $('grado').textContent = q.grado; $('lado').textContent = q.derecha ? 'Derecha' : 'Izquierda'; $('nota').className = q.grado === 1 ? 'cerrada' : '';
      $('flecha').setAttribute('d', FLECHAS[q.grado]); $('flecha').setAttribute('transform', q.derecha ? '' : 'translate(100 0) scale(-1 1)');
    }
    if (aviso.hasta && reloj > aviso.hasta || aviso.hasta === 0) $('aviso').textContent = '';
    mg.clearRect(0, 0, 360, 360); mg.drawImage(fondo, 0, 0);
    mg.fillStyle = '#ffc91f'; mg.strokeStyle = '#15181c'; mg.lineWidth = 4; mg.beginPath(); mg.arc(px(auto.x), pz(auto.z), 11, 0, 7); mg.fill(); mg.stroke();
  }

  function medir() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(innerWidth, innerHeight, false);
    camara.aspect = innerWidth / innerHeight; polvo.mat.uniforms.alto.value = renderer.domElement.height * 0.8;
  }
  addEventListener('resize', medir); medir();

  function dibujar(dt) {
    mostrarAuto(dt); moverCamara(dt); mundo.seguir(cuerpo.position, camara); mostrarHud();
    sonido.actualizar(auto, conductor.control.gas, enCarrera() && !pausa);
    renderer.render(mundo.escena, camara);
  }

  guardarAjustes(); ponerEn(auto, pista, 180); pantalla();
  const vibracion = crearVibracion(); let previo = performance.now(), proximaVibracion = 0, vibrando = false;
  renderer.setAnimationLoop((ahora) => {
    const dt = limitar((ahora - previo) / 1000, 0, 0.05); previo = ahora;
    entrada.sondear(); if (entrada.tipo() !== tipoMostrado) mostrarControles();
    if (!pausa) simular(dt);
    // Se renueva varias veces por segundo; al pausar o terminar, se apaga.
    const siente = ajustes.vibracion && carrera.estado === 'corriendo' && !pausa && entrada.tipo() !== 'teclado', { fuerte, debil } = vibracion(auto, dt);
    if (siente && ahora > proximaVibracion) { entrada.vibrar(fuerte, debil); proximaVibracion = ahora + 70; vibrando = true; }
    else if (!siente && vibrando) { entrada.vibrar(0, 0); vibrando = false; }
    dibujar(pausa ? 0 : dt);
  });

  // Ayuda para pruebas desde la consola.
  window.rally = { auto, carrera, pista, renderer, conductor, ajustes, ponerEn: (i) => { ponerEn(auto, pista, i); saltoCamara = true; }, adelantar(s) { for (let t = 0; t < s && !pausa; t += 1 / 60) simular(1 / 60); saltoCamara = true; } };
}
