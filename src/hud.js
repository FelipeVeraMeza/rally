// Indicadores durante la carrera.
import { estadoPieza } from './rally.js';
import { textoNota } from './copiloto.js';
import { t } from './idioma.js';
import { crearTelemetria } from './telemetria.js';
import { formatoTiempo, limitar } from './util.js';

const FLECHAS = { 1: 'M35 88V42Q35 22 55 22Q74 22 74 42V62M60 50L74 66L88 50', 2: 'M28 88V46Q28 34 40 34H80M64 18L82 34L64 50', 3: 'M30 88V62Q30 52 38 45L72 18M50 16L74 16L72 40', 4: 'M36 88V60Q36 50 42 42L64 14M44 20L65 13L70 34', 5: 'M42 88V56Q42 46 46 38L58 14M40 26L58 13L68 33', loma: 'M10 74Q34 74 42 48Q50 26 58 48Q66 74 90 74', agua: 'M10 40Q24 26 36 40T62 40T90 40M10 68Q24 54 36 68T62 68T90 68' };
const NEUTRO = { bien: '#8fe388', medio: '#ffc91f', mal: '#ff7a5c' }, DALTONICO = { bien: '#7db4ff', medio: '#f4f1e8', mal: '#ff9d2e' };

export function crearHud($, ajustes) {
  const telemetria = crearTelemetria($('telemetria')), mg = $('mapa').getContext('2d'), eg = $('estado').getContext('2d'), fondo = document.createElement('canvas'); fondo.width = fondo.height = 360;
  const visto = {}, poner = (id, texto) => { if (visto[id] !== texto) { visto[id] = texto; $(id).textContent = texto; } };
  let escala = 1, cx = 0, cz = 0, aviso = 0, grande = false, subtitulo = 0, marca = null, lento = 0;
  const px = (x) => 180 - (x - cx) * escala, pz = (z) => 180 - (z - cz) * escala; // norte arriba, sin espejar
  const colores = () => (ajustes().daltonico ? DALTONICO : NEUTRO);

  function dibujarEstado(auto) {
    const g = eg, C = colores(), W = 200, tono = (v) => (v > 0.6 ? C.mal : v > 0.25 ? C.medio : C.bien); g.clearRect(0, 0, W, 240); g.lineWidth = 3;
    // Auto visto desde arriba: neumaticos por temperatura y desgaste, carroceria por daño
    g.strokeStyle = tono(auto.danio.carroceria); g.beginPath(); g.roundRect(62, 22, 76, 150, 16); g.stroke();
    auto.ruedas.forEach((r, i) => { const x = i % 2 ? 142 : 34, y = i < 2 ? 34 : 116, malo = r.pinchada ? 1 : Math.max(r.desgaste, auto.danio.suspension[i]); g.fillStyle = tono(malo); g.fillRect(x, y, 24, 44); if (r.pinchada) { g.fillStyle = '#15181c'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.fillText('!', x + 12, y + 31); } });
    g.fillStyle = tono(Math.max(estadoPieza(auto, 'motor'), estadoPieza(auto, 'radiador'), limitar((auto.tempMotor - 105) / 25, 0, 1))); g.fillRect(80, 34, 40, 34); g.fillStyle = tono(estadoPieza(auto, 'caja')); g.fillRect(86, 82, 28, 22); g.fillStyle = tono(estadoPieza(auto, 'direccion')); g.fillRect(66, 72, 68, 6);
    g.font = '600 20px "Bahnschrift", "Arial Narrow", sans-serif'; g.textAlign = 'left'; g.fillStyle = '#f4f1e8'; g.fillText(`${Math.round(auto.tempMotor)} °C`, 34, 200); g.fillText(`${Math.round(auto.combustible / 0.745)} L`, 128, 200);
    g.fillStyle = 'rgba(244,241,232,.2)'; g.fillRect(34, 212, 132, 7); g.fillStyle = auto.combustible < 5 ? C.mal : '#f4f1e8'; g.fillRect(34, 212, 132 * limitar(auto.combustible / auto.ficha.combustible, 0, 1), 7);
  }
  return {
    avisar(texto, dura, esGrande = false) { aviso = dura; grande = esGrande; poner('aviso', texto); $('aviso').className = esGrande ? 'grande' : ''; },
    quitarAviso() { aviso = 0; poner('aviso', ''); }, get avisoFijo() { return aviso > 1e5; },
    subtitular(texto) { if (!ajustes().subtitulos) return; poner('subtitulo', texto); subtitulo = 3.2; },
    marcar(dif) { marca = dif == null ? null : { dif, hasta: 3.5 }; },
    trazar(pista) {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < pista.n; i += 3) { x0 = Math.min(x0, pista.x[i]); x1 = Math.max(x1, pista.x[i]); z0 = Math.min(z0, pista.z[i]); z1 = Math.max(z1, pista.z[i]); }
      escala = 316 / Math.max(x1 - x0, z1 - z0); cx = (x0 + x1) / 2; cz = (z0 + z1) / 2; const g = fondo.getContext('2d'); g.clearRect(0, 0, 360, 360); g.lineJoin = 'round';
      for (const [w, c] of [[15, 'rgba(21,24,28,.75)'], [7, '#f4f1e8']]) { g.beginPath(); for (let i = 0; i < pista.n; i += 4) g.lineTo(px(pista.x[i]), pz(pista.z[i])); g.closePath(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
      g.fillStyle = '#1d4fd8'; g.beginPath(); g.arc(px(pista.x[0]), pz(pista.z[0]), 9, 0, 7); g.fill();
    },
    actualizar(s, dt, fantasma, cuadros) {
      const { auto, carrera, pista } = s, a = ajustes(), mph = a.unidades === 'mph', C = colores(); aviso -= dt; subtitulo -= dt; if (aviso <= 0) poner('aviso', ''); if (subtitulo <= 0) poner('subtitulo', '');
      poner('tiempo', formatoTiempo(carrera.tiempo)); poner('velocidad', String(Math.round(auto.rapidez * (mph ? 2.23694 : 3.6)))); poner('unidad', mph ? 'mph' : 'km/h'); poner('marcha', auto.marcha < 0 ? 'R' : String(auto.marcha || 'N')); poner('pena', carrera.pena ? `+${carrera.pena} s` : '');
      const rpm = auto.motor.rpm, v = $('vueltas'), clase = rpm > 7200 ? 'corte' : rpm > 6400 ? 'alto' : ''; v.firstElementChild.style.transform = `scaleX(${limitar(rpm / auto.ficha.motor.corte, 0, 1)})`; if (v.className !== clase) v.className = clase;
      poner('mejor', carrera.record ? `${t('Récord')} ${formatoTiempo(carrera.record.tiempo)}` : '');
      if (marca && (marca.hasta -= dt) <= 0) marca = null; const d = marca?.dif ?? (s.fantasma ? s.difFantasma : null); poner('diferencia', d == null ? '' : `${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}`); $('diferencia').style.color = d < 0 ? C.bien : C.mal;
      const { nota: q, sigue } = s.nota, ver = !!q && carrera.estado === 'corriendo' && a.copiloto; $('nota').hidden = !ver;
      if (ver) { const curva = q.tipo === 'curva'; poner('grado', curva ? String(q.grado) : ''); poner('lado', curva ? textoNota(q).replace(/ \d/, '') : textoNota(q)); poner('sigue', sigue ? `→ ${textoNota(sigue)}` : ''); poner('metros', s.nota.metros > 5 ? `${s.nota.metros} m` : ''); $('nota').className = curva && q.grado === 1 ? 'cerrada' : ''; $('flecha').setAttribute('d', FLECHAS[curva ? q.grado : q.tipo]); $('flecha').setAttribute('transform', curva && !q.derecha ? 'translate(100 0) scale(-1 1)' : ''); }
      $('mapa').hidden = !a.mapa; $('telemetria').hidden = !a.telemetria; $('estado').hidden = !a.estado || a.telemetria; $('cuadros').hidden = !a.mostrarCuadros;
      if (a.mapa) { mg.clearRect(0, 0, 360, 360); mg.drawImage(fondo, 0, 0); const punto = (x, z, r, c) => { mg.fillStyle = c; mg.strokeStyle = '#15181c'; mg.lineWidth = 4; mg.beginPath(); mg.arc(px(x), pz(z), r, 0, 7); mg.fill(); mg.stroke(); }; if (fantasma) punto(fantasma.x, fantasma.z, 8, '#bfe3ff'); punto(auto.x, auto.z, 11, '#ffc91f'); }
      if (a.telemetria) telemetria(auto, s.conductor.control, C); else if (a.estado && (lento -= dt) <= 0) { lento = 0.1; dibujarEstado(auto); }
      if (a.mostrarCuadros) poner('cuadros', cuadros); void pista;
    },
    limpiar() { aviso = subtitulo = 0; marca = null; poner('aviso', ''); poner('subtitulo', ''); },
  };
}
