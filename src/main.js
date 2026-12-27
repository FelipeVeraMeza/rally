// Arranque: crea las piezas del juego y las conecta.
import * as T from '../lib/three.module.js';
import { validarAjustes } from './ajustes.js';
import { crearAlmacen } from './almacen.js';
import { crearEntrada } from './entrada.js';
import { crearHud } from './hud.js';
import { elegirIdioma, t } from './idioma.js';
import { crearJuego } from './juego.js';
import { crearLogros } from './logros.js';
import { crearMarcas } from './marcas.js';
import { crearMenu } from './menu.js';
import { crearPantallas } from './pantallas.js';
import { crearSonido } from './sonido.js';
import { crearTactil } from './tactil.js';

const $ = (id) => document.getElementById(id), param = new URLSearchParams(location.search);

function almacenDelNavegador() { try { return globalThis.localStorage; } catch { return null; } }

async function iniciar() {
  const almacen = crearAlmacen(almacenDelNavegador()), ajustes = almacen.leer('ajustes', validarAjustes, validarAjustes(null)); document.documentElement.lang = elegirIdioma(ajustes.idioma);
  const renderer = new T.WebGLRenderer({ canvas: $('juego'), antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.outputColorSpace = T.SRGBColorSpace;
  const marcas = crearMarcas(almacen), logros = crearLogros(almacen), menu = crearMenu($('panel')), sonido = crearSonido(() => ajustes), hud = crearHud($, () => ajustes); let juego = null, pantallas = null;

  function accion(que) {
    if (juego.accion(que)) return;
    if (que === 'aceptar') menu.aceptar(); else if (que === 'volver' || que === 'pausa') menu.volver(); else if (['arriba', 'abajo', 'izquierda', 'derecha'].includes(que)) menu.mover(que);
  }
  let mostrado = 'teclado';
  const entrada = crearEntrada({ manejando: () => juego?.estado === 'jugando', accion, ajustes: () => ajustes, conexion(hay, nombre, sirve) {
    if (hay) hud.avisar(sirve ? t('{mando} conectado', { mando: t(nombre) }) : t('El navegador no reconoce este mando. Configúralo en Ajustes, Controles.'), sirve ? 2 : 5);
    else if (sirve) juego?.pausar(t('Se desconectó el mando. Conéctalo de nuevo o sigue con el teclado.'));
  } });
  const tactil = crearTactil($('tactil'), entrada, accion); tactil.mostrar(ajustes.tactil);
  juego = crearJuego({ $, renderer, ajustes, entrada, hud, sonido, marcas, logros, pantallas: () => pantallas, piloto: param.has('piloto') });
  pantallas = crearPantallas({ menu, juego, ajustes, almacen, marcas, logros, entrada, hud, sonido, tactil });

  addEventListener('resize', juego.medir);
  addEventListener('blur', () => { entrada.soltar(); if (!param.has('piloto')) juego.pausar(); });
  document.addEventListener('visibilitychange', () => sonido.dormir(document.hidden));
  // Si la tarjeta de video se reinicia, el juego se pausa y vuelve a preparar la luz
  $('juego').addEventListener('webglcontextlost', (e) => { e.preventDefault(); juego.pausar(t('Se reinició la tarjeta de video. Presiona Seguir.')); });
  $('juego').addEventListener('webglcontextrestored', () => { juego.mundo?.ambiente(juego.mundo.actual); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || param.has('sinred'))) navigator.serviceWorker.register('sw.js').catch(() => {});

  window.rally = { juego, pantallas, menu, ajustes, almacen, entrada, sonido, hud, marcas, T };
  pantallas.inicio(); await juego.cargar(pantallas.eleccion, { reglaje: pantallas.reglaje() }); pantallas.inicio();
  renderer.setAnimationLoop((ahora) => { juego.cuadro(ahora); if (entrada.tipo() !== mostrado) { mostrado = entrada.tipo(); if (['ayuda', 'pausa', 'controles'].includes(menu.id)) menu.refrescar(); } });
}

iniciar().catch((e) => {
  console.error(e); document.body.dataset.estado = 'falla';
  $('espera').textContent = t('No se pudo iniciar el juego. Actualiza el navegador y revisa que tenga activada la aceleración por hardware.');
});
