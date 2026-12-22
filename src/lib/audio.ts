import type { Note } from '../engine/types.ts';
import { live } from './settings.tsx';

let ctx: AudioContext | null = null, out: GainNode | null = null, active: AudioScheduledSourceNode[] = [];
function ac() { if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.connect(ctx.destination); } if (ctx.state === 'suspended') void ctx.resume(); out!.gain.value = live.muted ? 0 : live.volume; return ctx; }
export const stopAudio = () => { active.forEach((s) => { try { s.stop(); } catch { /* bitmiş */ } }); active = []; };
function tone(c: AudioContext, f: number, t: number, d: number, type: OscillatorType, g: number, a = 0.01, slide?: number) {
  const o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e).connect(out!); o.start(t); o.stop(t + d + 0.05); active.push(o);
}
/** Özgün sentez: her tını temel dalgaların farklı zarflarla birleşimidir. Süreyi (ms) döndürür. */
export function play(notes: Note[]): number {
  let end = 0;
  try {
    const c = ac(), t0 = c.currentTime + 0.06;
    for (const n of notes) {
      const t = t0 + n.t; end = Math.max(end, n.t + n.d);
      switch (n.w) {
        case 'davul': tone(c, 170, t, 0.28, 'sine', 0.9, 0.002, 48); tone(c, 320, t, 0.05, 'triangle', 0.3, 0.001, 90); break;
        case 'can': [1, 2.76, 5.4].forEach((h, i) => tone(c, n.f * h, t, 1.1 / (i + 1), 'sine', 0.32 / (i + 1), 0.003)); break;
        case 'flut': tone(c, n.f, t, n.d + 0.1, 'sine', 0.42, 0.09); tone(c, n.f * 2, t, n.d, 'sine', 0.06, 0.12); break;
        case 'gitar': { const len = Math.round(c.sampleRate / n.f), total = Math.round(c.sampleRate * 1.3), b = c.createBuffer(1, total, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < len; i++) x[i] = Math.random() * 2 - 1; for (let i = len; i < total; i++) x[i] = 0.4975 * (x[i - len] + x[Math.max(0, i - len - 1)]); const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.5; s.buffer = b; s.connect(g).connect(out!); s.start(t); active.push(s); break; }
        default: tone(c, n.f, t, n.d + 0.25, 'triangle', 0.42, 0.006); tone(c, n.f * 2, t, n.d * 0.7, 'sine', 0.13, 0.004); tone(c, n.f * 3, t, n.d * 0.35, 'sine', 0.05, 0.003);
      }
    }
  } catch { /* ses aygıtı yok */ }
  return end * 1000 + 150;
}
export const sfx = {
  good: () => play([{ f: 523, t: 0, d: 0.12 }, { f: 659, t: 0.1, d: 0.12 }, { f: 784, t: 0.2, d: 0.25 }]), soft: () => play([{ f: 392, t: 0, d: 0.15, w: 'flut' }, { f: 349, t: 0.16, d: 0.22, w: 'flut' }]),
  tap: () => play([{ f: 660, t: 0, d: 0.04 }]), win: () => play([523, 659, 784, 1046].map((f, i) => ({ f, t: i * 0.13, d: 0.2 }))),
};
/* ---- Türkçe sesli yönerge ---- */
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
export const trVoice = () => synth?.getVoices().find((v) => v.lang.toLowerCase().startsWith('tr'));
export function speak(text: string) { if (!synth || live.muted) return; synth.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/___/g, ' boşluk ').replace(/→/g, ', ').replace(/−/g, ' eksi ')); u.lang = 'tr-TR'; u.rate = 0.92; u.volume = live.volume; const v = trVoice(); if (v) u.voice = v; synth.speak(u); }
export const hush = () => synth?.cancel();
