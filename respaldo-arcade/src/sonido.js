// Sonido sintetizado (sin archivos) y copiloto con la voz del sistema.
import { limitar } from './util.js';

const RAZONES = [0, 11, 19, 28, 38, 52]; // velocidad maxima de cada marcha, m/s
export function marcha(v) {
  if (v < -0.5) return { numero: 'R', rpm: limitar(0.25 - v / 14, 0, 1) };
  let m = 1; while (m < 5 && v > RAZONES[m]) m++;
  return { numero: m, rpm: limitar(m === 1 ? 0.18 + (v / RAZONES[1]) * 0.8 : 0.45 + ((v - RAZONES[m - 1]) / (RAZONES[m] - RAZONES[m - 1])) * 0.53, 0.18, 1) };
}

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
      const { rpm } = marcha(auto.adelante), f = 48 + rpm * 128;
      for (const [o, r] of motor.osc) suaveA(o.frequency, f * r, 0.04);
      suaveA(motor.filtro.frequency, 380 + rpm * 900 + gas * 900);
      suaveA(motor.vol.gain, activo ? 0.13 + gas * 0.12 : 0);
      const derrape = auto.enSuelo ? limitar(Math.abs(auto.lateral) / 9, 0, 1) : 0;
      suaveA(grava.gain, activo && auto.enSuelo ? limitar(auto.rapidez / 45, 0, 1) * 0.14 + derrape * 0.3 : 0);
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
