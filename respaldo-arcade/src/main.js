import * as T from '../../lib/three.module.js';
import { crearPista } from './pista.js';
import { crearDecorado } from './decorado.js';
import { avanzar, crearAuto, crearObstaculos } from './fisica.js';
import { crearCarrera, SALIDA } from './carrera.js';
import { pilotar } from './piloto.js';
import { crearMundo, COLOR_NIEBLA } from './mundo.js';
import { crearModeloAuto } from './auto3d.js';
import { crearPolvo } from './polvo.js';
import { crearSonido, marcha } from './sonido.js';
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
  const modelo = crearModeloAuto(); mundo.escena.add(modelo.grupo);
  const polvo = crearPolvo(mundo.escena), sonido = crearSonido();
  const camara = new T.PerspectiveCamera(62, 1, 0.1, 1200);
  const auto = crearAuto(pista);

  // --- Record guardado en este navegador. Si cambia el circuito, empieza de nuevo.
  const CLAVE = `rally.record.${pista.n}`;
  const leer = () => { try { const r = JSON.parse(localStorage.getItem(CLAVE)); return r?.tiempo > 0 && Array.isArray(r.parciales) ? r : null; } catch { return null; } };
  const guardar = (r) => { try { localStorage.setItem(CLAVE, JSON.stringify(r)); } catch { /* sin almacenamiento */ } };
  const carrera = crearCarrera(pista, leer());

  // --- Controles
  const teclas = new Set();
  let pausa = false, camaraInterior = false, control = { gas: 0, freno: 0, giro: 0, mano: false };
  const SON = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'freno', KeyS: 'freno', ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', Space: 'mano' };
  const enCarrera = () => carrera.estado === 'cuenta' || carrera.estado === 'corriendo';
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (SON[e.code]) { if (enCarrera() && !pausa) { teclas.add(SON[e.code]); e.preventDefault(); } return; }
    if (e.repeat) return;
    if (e.code === 'KeyR' && carrera.estado === 'corriendo' && !pausa) reaparecer();
    else if (e.code === 'KeyC') camaraInterior = !camaraInterior;
    else if (e.code === 'KeyM') avisar(sonido.alternar() ? 'Sonido apagado' : 'Sonido activado', 1.2);
    else if ((e.code === 'Escape' || e.code === 'KeyP') && enCarrera()) pausar(!pausa);
  });
  addEventListener('keyup', (e) => teclas.delete(SON[e.code]));
  addEventListener('blur', () => { teclas.clear(); if (enCarrera() && !piloto) pausar(true); });
  $('jugar').addEventListener('click', () => { sonido.iniciar(); if (pausa) pausar(false); else largar(); });

  function largar() {
    pausa = false; teclas.clear(); polvo.limpiar(); auto.colocar(SALIDA); carrera.iniciar();
    ultimaNota = null; ultimaCuenta = 0; aviso.hasta = 0; $('aviso').textContent = '';
    $('jugar').blur(); saltoCamara = true; pantalla();
  }
  function reaparecer() { auto.colocar(carrera.reaparicion(auto.indice)); carrera.saltado = false; polvo.limpiar(); saltoCamara = true; aviso.hasta = 0; }
  function pausar(si) { pausa = si; teclas.clear(); if (si) sonido.callar(); pantalla(); }

  function pantalla() {
    document.body.dataset.estado = pausa ? 'pausa' : carrera.estado;
    if (enCarrera() && !pausa) return;
    const r = carrera.record; let titulo = 'Rally', texto, boton = 'Largar', lista = [];
    if (pausa) { titulo = 'Pausa'; texto = `Llevas ${formatoTiempo(carrera.tiempo)}.`; boton = 'Seguir'; }
    else if (carrera.estado === 'meta') {
      titulo = formatoTiempo(carrera.tiempo); boton = 'Correr de nuevo';
      texto = carrera.mejoro ? 'Nuevo récord. Ese es el tiempo que tienes que bajar ahora.' : `Quedaste a ${(carrera.tiempo - r.tiempo).toFixed(2)} s de tu récord, ${formatoTiempo(r.tiempo)}.`;
      lista = carrera.parciales.map((t, i, a) => [`Tramo ${i + 1}`, formatoTiempo(t - (a[i - 1] ?? 0))]);
    } else texto = r ? `Una vuelta de tierra contra el reloj. Tu récord es ${formatoTiempo(r.tiempo)}.` : 'Una vuelta de tierra contra el reloj. El copiloto te canta las curvas: 1 es muy cerrada, 5 casi recta.';
    $('titulo').textContent = titulo; $('texto').textContent = texto; $('jugar').textContent = boton; $('jugar').disabled = false;
    $('resultados').hidden = !lista.length; $('teclas').hidden = lista.length > 0;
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
      control = { gas: 0, freno: 0, giro: 0, mano: false };
    } else if (carrera.estado === 'corriendo' && !piloto) {
      control = { gas: +teclas.has('gas'), freno: +teclas.has('freno'), giro: teclas.has('der') - teclas.has('izq'), mano: teclas.has('mano') };
    } else control = pilotar(auto, pista, enCarrera() ? 1 : 0.8);

    if (carrera.estado !== 'cuenta') avanzar(auto, control, pista, obstaculos, dt);
    const evento = carrera.avanzar(auto, dt);
    if (evento === 'largada') { avisar('¡Ya!', 0.8, true); sonido.pitido(880, 0.4); }
    if (evento === 'control') { sonido.pitido(660, 0.12); marcaHasta = reloj + 3.5; }
    if (evento === 'saltado') avisar('Te saltaste un tramo. Presiona R para volver.', 1e9);
    if (evento !== 'saltado' && aviso.hasta > 1e8 && !carrera.saltado) aviso.hasta = 0;
    if (evento === 'meta') { if (carrera.mejoro) guardar(carrera.record); sonido.pitido(990, 0.5); sonido.callar(); teclas.clear(); $('aviso').textContent = ''; pantalla(); }
    if (auto.golpe > 2) { sonido.golpe(auto.golpe); sacudida = Math.min(0.5, auto.golpe / 25); }
    if (auto.caida > 5) { sonido.golpe(auto.caida * 0.5); amortiguador = -Math.min(0.22, auto.caida / 60); }

    if (carrera.estado === 'corriendo') {
      const q = notaActual();
      if (q !== ultimaNota) {
        ultimaNota = q;
        if (q) sonido.hablar(`${q.derecha ? 'Derecha' : 'Izquierda'} ${['', 'uno', 'dos', 'tres', 'cuatro', 'cinco'][q.grado]}`);
      }
    }
    // Polvo
    if (auto.enSuelo && auto.rapidez > 4) {
      const derrape = limitar(Math.abs(auto.lateral) / 8, 0, 1), f = (limitar(auto.rapidez / 50, 0, 0.6) + derrape * 0.4) * (auto.enRuta ? 1 : 0.4);
      acumulado += dt * (25 + derrape * 90 + auto.rapidez);
      const sx = Math.sin(auto.yaw), cz = Math.cos(auto.yaw);
      while (acumulado > 1) {
        acumulado--; const s = Math.random() < 0.5 ? -0.8 : 0.8;
        polvo.emitir(auto.x - sx * 1.5 + cz * s, auto.y, auto.z - cz * 1.5 - sx * s, auto.vx, auto.vz, f);
      }
    }
    polvo.avanzar(dt);
  }

  // --- Dibujo
  let acumulado = 0, sacudida = 0, amortiguador = 0, rodado = 0, marcaHasta = 0, saltoCamara = true, orbita = 0;
  const normal = new T.Vector3(0, 1, 0), arriba = new T.Vector3(0, 1, 0), mira = new T.Vector3(), deseada = new T.Vector3();
  const base = new T.Matrix4(), ex = new T.Vector3(), ez = new T.Vector3(), giroMeta = new T.Quaternion();
  let rumbo = 0, ladeo = 0, cabeceo = 0, previaAdelante = 0;

  function mostrarAuto(dt) {
    const e = 1.3, h = (x, z) => pista.altura(x, z);
    if (auto.enSuelo) normal.set(h(auto.x - e, auto.z) - h(auto.x + e, auto.z), 2 * e, h(auto.x, auto.z - e) - h(auto.x, auto.z + e)).normalize();
    arriba.lerp(normal, saltoCamara ? 1 : 1 - Math.exp(-12 * dt)).normalize();
    ez.set(Math.sin(auto.yaw), 0, Math.cos(auto.yaw)); ex.crossVectors(arriba, ez).normalize(); ez.crossVectors(ex, arriba);
    modelo.grupo.quaternion.copy(giroMeta.setFromRotationMatrix(base.makeBasis(ex, arriba, ez)));
    modelo.grupo.position.set(auto.x, auto.y, auto.z);
    const acel = dt > 0 ? (auto.adelante - previaAdelante) / dt : 0; previaAdelante = auto.adelante;
    const k = 1 - Math.exp(-7 * dt);
    ladeo = mezclar(ladeo, limitar(-auto.giro * auto.adelante * 0.0028, -0.1, 0.1), k);
    cabeceo = mezclar(cabeceo, limitar(-acel * 0.004, -0.06, 0.08), k);
    amortiguador *= Math.exp(-6 * dt);
    modelo.carroceria.rotation.set(cabeceo, 0, ladeo); modelo.carroceria.position.y = amortiguador;
    rodado += (auto.adelante / 0.35) * dt;
    for (const r of modelo.ruedas) r.rotation.x = rodado;
    for (const d of modelo.delanteras) d.rotation.y = -auto.volante * 0.42;
    modelo.luzFreno.emissiveIntensity = control.freno && auto.adelante > 0.5 ? 2.4 : 0.15;
  }

  function moverCamara(dt) {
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
        const s = Math.sin(auto.yaw), c = Math.cos(auto.yaw);
        camara.position.set(auto.x + s * 0.75, auto.y + 1.32, auto.z + c * 0.75);
        mira.set(auto.x + s * 20, auto.y + 1.1 + ez.y * 20, auto.z + c * 20);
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
    $('velocidad').textContent = Math.round(auto.rapidez * 3.6); $('marcha').textContent = marcha(auto.adelante).numero;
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
    mostrarAuto(dt); moverCamara(dt); mundo.seguir(modelo.grupo.position, camara); mostrarHud();
    sonido.actualizar(auto, control.gas, enCarrera() && !pausa);
    renderer.render(mundo.escena, camara);
  }

  auto.colocar(150); pantalla();
  let previo = performance.now();
  renderer.setAnimationLoop((ahora) => {
    const dt = limitar((ahora - previo) / 1000, 0, 0.05); previo = ahora;
    if (!pausa) simular(dt);
    dibujar(pausa ? 0 : dt);
  });

  // Ayuda para pruebas desde la consola.
  window.rally = { auto, carrera, pista, renderer, adelantar(s) { for (let t = 0; t < s && !pausa; t += 1 / 60) simular(1 / 60); saltoCamara = true; } };
}
