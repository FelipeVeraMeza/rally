// Sonido sintetizado (sin archivos) y copiloto con la voz del sistema. Volumenes separados: motor, ambiente y voz.
import { NOMBRES_SUP } from './superficies.js';
import { limitar } from './util.js';

// Tono y volumen del rodado en cada superficie
const RODADO = { ripio: [1500, 1], arena: [700, 0.75], barro: [420, 0.8], nieve: [900, 0.5], hielo: [2600, 0.25], asfalto: [260, 0.5] };

export function crearSonido(ajustes) {
  let ctx, salida, bus = {}, motor, grava, filtroGrava, viento, lluvia, soplo, chillido, mudo = false, gasPrevio = 0, marchaPrevia = 1, truenos = 0, ruidoBase;
  const nivel = () => (mudo ? 0 : ajustes().general);
  const a = (p, v, t = 0.05) => p.setTargetAtTime(v, ctx.currentTime, t);
  const voz = (lengua) => window.speechSynthesis?.getVoices().find((v) => v.lang.startsWith(lengua)) ?? null;
  const ruido = (type, f, q, destino) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruidoBase; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(destino); s.start(); return [g, b]; };

  function iniciar() {
    if (ctx) { ctx.resume(); return; }
    try { ctx = new AudioContext(); } catch { return; }
    // Un compresor al final evita que los golpes saturen
    const tope = ctx.createDynamicsCompressor(); tope.connect(ctx.destination); salida = ctx.createGain(); salida.gain.value = nivel() * 0.65; salida.connect(tope);
    for (const k of ['motor', 'ambiente']) { bus[k] = ctx.createGain(); bus[k].gain.value = ajustes()[k]; bus[k].connect(salida); }
    ruidoBase = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = ruidoBase.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 600; const vol = ctx.createGain(); vol.gain.value = 0; filtro.connect(vol).connect(bus.motor);
    const osc = [['sawtooth', 1, 0.5], ['square', 0.5, 0.32], ['sawtooth', 1.51, 0.16], ['triangle', 2.02, 0.12]].map(([type, r, g]) => { const o = ctx.createOscillator(), k = ctx.createGain(); o.type = type; k.gain.value = g; o.connect(k).connect(filtro); o.start(); return [o, r]; });
    const silbido = ctx.createOscillator(), gs = ctx.createGain(); silbido.type = 'sine'; gs.gain.value = 0; silbido.connect(gs).connect(bus.motor); silbido.start(); const caja = ctx.createOscillator(), gc = ctx.createGain(); caja.type = 'triangle'; gc.gain.value = 0; caja.connect(gc).connect(bus.motor); caja.start();
    motor = { osc, filtro, vol, silbido, gs, caja, gc };
    [grava, filtroGrava] = ruido('bandpass', 1500, 0.6, bus.ambiente); [viento] = ruido('lowpass', 420, 0.3, bus.ambiente); [lluvia] = ruido('highpass', 2400, 0.4, bus.ambiente); [soplo] = ruido('bandpass', 2800, 1.2, bus.motor);
    const c1 = ctx.createOscillator(), c2 = ctx.createOscillator(), fc = ctx.createBiquadFilter(); chillido = ctx.createGain(); chillido.gain.value = 0; c1.type = c2.type = 'sawtooth'; c1.frequency.value = 640; c2.frequency.value = 668; fc.type = 'bandpass'; fc.frequency.value = 1100; fc.Q.value = 2.5; c1.connect(fc); c2.connect(fc); fc.connect(chillido).connect(bus.ambiente); c1.start(); c2.start();
  }
  const estallido = (fuerza, f, dura, tipo = 'bandpass', destino = bus.motor) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = ruidoBase; b.type = tipo; b.frequency.value = f; g.gain.setValueAtTime(fuerza, t); g.gain.exponentialRampToValueAtTime(0.001, t + dura); s.connect(b).connect(g).connect(destino); s.start(t, Math.random()); s.stop(t + dura); };
  const s = {
    iniciar, get listo() { return !!ctx; },
    actualizar(auto, gas, activo, llueve, dt) {
      if (!ctx) return;
      // Cuatro cilindros: dos explosiones por vuelta.
      const m = auto.motor, rpm = m.rpm / auto.ficha.motor.corte, f = Math.max(m.rpm, 500) / 30, carga = m.cortado || auto.calado ? 0 : gas, turbo = m.turbo, on = activo ? 1 : 0, roto = auto.danio?.motor ?? 0;
      for (const [o, r] of motor.osc) a(o.frequency, f * r * (1 + (Math.random() - 0.5) * 0.06 * roto), 0.02);
      a(motor.filtro.frequency, 320 + rpm * 1000 + carga * 1100, 0.03); a(motor.vol.gain, on * (auto.calado ? 0 : 0.1 + rpm * 0.05 + carga * 0.12), 0.03);
      a(motor.silbido.frequency, 2200 + turbo * 4200, 0.06); a(motor.gs.gain, on * turbo * turbo * 0.012 * (0.3 + carga), 0.05); a(motor.caja.frequency, 180 + auto.rapidez * 26, 0.05); a(motor.gc.gain, on * limitar(auto.rapidez / 40, 0, 1) * 0.022, 0.08);
      if (activo) {
        if (gasPrevio - gas > 0.25 && turbo > 0.55) estallido(0.16 * turbo, 3200, 0.32); // valvula de alivio
        if (gas < 0.1 && m.rpm > 5000) { truenos -= dt; if (truenos < 0) { truenos = 0.06 + Math.random() * 0.3; if (Math.random() < 0.6) estallido(0.3 + Math.random() * 0.3, 240 + Math.random() * 300, 0.09, 'lowpass'); } }
        if (auto.marcha !== marchaPrevia) estallido(0.12, 900, 0.06);
      }
      gasPrevio += (gas - gasPrevio) * Math.min(1, dt * 9); marchaPrevia = auto.marcha;
      let roce = 0, tocan = 0, goma = 0, tipo = 'ripio'; for (const r of auto.ruedas) if (r.toca) { const q = limitar(r.patina / 9, 0, 1); roce += q / 4; tocan += 0.25; tipo = NOMBRES_SUP[r.tipo] ?? 'ripio'; if (tipo === 'asfalto') goma += limitar((r.patina - 2) / 8, 0, 1) / 4; }
      const [tono, fuerte] = RODADO[auto.enRuta ? tipo : 'arena']; a(filtroGrava.frequency, tono + auto.rapidez * 12, 0.1); a(grava.gain, on * fuerte * (limitar(auto.rapidez / 45, 0, 1) * 0.18 * tocan + (tipo === 'asfalto' ? 0.05 : roce * 0.34)));
      a(chillido.gain, on * goma * (1 - llueve * 0.7) * 0.11, 0.04); a(viento.gain, on * limitar(auto.rapidez / 50, 0, 1) ** 2 * 0.28, 0.2); a(lluvia.gain, on * llueve * 0.07, 0.4);
    },
    volumen() { if (!ctx) return; a(salida.gain, nivel() * 0.65); for (const k in bus) a(bus[k].gain, ajustes()[k]); },
    pitido(f = 440, dura = 0.18) { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.11, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dura); o.connect(g).connect(salida); o.start(); o.stop(ctx.currentTime + dura); },
    golpe(fuerza) { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.2); g.gain.setValueAtTime(limitar(fuerza / 14, 0.1, 0.9), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(g).connect(bus.ambiente); o.start(); o.stop(t + 0.3); if (fuerza > 3) estallido(limitar(fuerza / 20, 0.1, 0.6), 1900, 0.25, 'bandpass', bus.ambiente); },
    agua() { if (ctx) estallido(0.4, 1200, 0.5, 'bandpass', bus.ambiente); },
    hablar(texto, lengua = 'es') {
      const v = voz(lengua), vol = nivel() * ajustes().voz; if (!v || !(vol > 0)) return false;
      const u = new SpeechSynthesisUtterance(texto); u.voice = v; u.lang = v.lang; u.rate = 1.35; u.volume = Math.min(1, vol * 1.2); speechSynthesis.cancel(); speechSynthesis.speak(u); return true;
    },
    callar() { window.speechSynthesis?.cancel(); }, dormir(si) { if (ctx) { if (si) ctx.suspend(); else ctx.resume(); } if (si) s.callar(); },
    alternar() { mudo = !mudo; s.volumen(); if (mudo) s.callar(); return mudo; }, get mudo() { return mudo; }, get contexto() { return ctx; }, get final() { return salida; },
  };
  return s;
}
