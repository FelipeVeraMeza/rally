// Sonido sintetizado (sin archivos) y copiloto con la voz del sistema.
import { limitar } from './util.js';

export function crearSonido() {
  let ctx, salida, motor, grava, viento, mudo = false;
  const voz = () => window.speechSynthesis?.getVoices().find((v) => v.lang.startsWith('es')) ?? null;
  function iniciar() {
    if (ctx) { ctx.resume(); return; }
    try { ctx = new AudioContext(); } catch { return; }
    salida = ctx.createGain(); salida.gain.value = mudo ? 0 : 0.5; salida.connect(ctx.destination);
    const filtro = ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 600;
    const vol = ctx.createGain(); vol.gain.value = 0; filtro.connect(vol).connect(salida);
    const osc = [['sawtooth', 1, 0.5], ['square', 0.5, 0.32], ['sawtooth', 1.51, 0.16]].map(([type, r, g]) => {
      const o = ctx.createOscillator(), k = ctx.createGain(); o.type = type; k.gain.value = g; o.connect(k).connect(filtro); o.start(); return [o, r];
    });
    motor = { osc, filtro, vol };
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ruido = (type, f, q) => {
      const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0;
      s.connect(b).connect(g).connect(salida); s.start(); return g;
    };
    grava = ruido('bandpass', 1500, 0.6); viento = ruido('lowpass', 420, 0.3);
  }
  const suaveA = (p, v, t = 0.05) => p.setTargetAtTime(v, ctx.currentTime, t);
  return {
    iniciar,
    actualizar(auto, gas, activo) {
      if (!ctx) return;
      // Cuatro cilindros: dos explosiones por vuelta.
      const rpm = auto.motor.rpm / auto.ficha.motor.corte, f = Math.max(auto.motor.rpm, 900) / 30, carga = auto.motor.cortado ? 0 : gas;
      for (const [o, r] of motor.osc) suaveA(o.frequency, f * r, 0.02);
      suaveA(motor.filtro.frequency, 320 + rpm * 1000 + carga * 1100, 0.03);
      suaveA(motor.vol.gain, activo ? 0.1 + rpm * 0.05 + carga * 0.12 : 0, 0.03);
      let roce = 0, tocan = 0; for (const r of auto.ruedas) if (r.toca) { roce += limitar(r.patina / 9, 0, 1) / 4; tocan += 0.25; }
      suaveA(grava.gain, activo ? limitar(auto.rapidez / 45, 0, 1) * 0.16 * tocan + roce * 0.32 : 0);
      suaveA(viento.gain, activo ? limitar(auto.rapidez / 50, 0, 1) ** 2 * 0.28 : 0, 0.2);
    },
    pitido(f = 440, dura = 0.18) {
      if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(0.14, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dura);
      o.connect(g).connect(salida); o.start(); o.stop(ctx.currentTime + dura);
    },
    golpe(fuerza) {
      if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.2);
      g.gain.setValueAtTime(limitar(fuerza / 14, 0.1, 0.9), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(g).connect(salida); o.start(); o.stop(t + 0.3);
    },
    hablar(texto) {
      const v = voz(); if (mudo || !v) return;
      const u = new SpeechSynthesisUtterance(texto); u.voice = v; u.lang = v.lang; u.rate = 1.35;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    },
    callar() { window.speechSynthesis?.cancel(); },
    alternar() { mudo = !mudo; if (ctx) suaveA(salida.gain, mudo ? 0 : 0.5); if (mudo) this.callar(); return mudo; },
  };
}
