import type { Note, Option, Scene, Template, Timbre } from '../types.ts';
import type { Rng } from '../rng.ts';
import { buildOptions, obj, sc, shape } from '../scene.ts';

const cat = 'muzik' as const;
/** Beş sesli dizi (do majör pentatonik), iki oktav */
const P = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880];
const mel = (ix: number[], w: Timbre = 'piyano', gap = 0.45): Note[] => ix.map((i, k) => ({ f: P[i], t: k * gap, d: gap * 0.9, w }));
const label = (xs: Option[]) => xs.map((o, i) => ({ ...o, text: `${i + 1}. ses` }));
const near = (r: Rng, m: number[]) => { const k = r.int(0, m.length - 1), x = [...m]; x[k] = Math.max(0, Math.min(9, x[k] + r.pick([-3, -2, 2, 3]))); return x; };
const graph = (m: number[]): Scene => { const lo = Math.min(...m), hi = Math.max(...m), x = (i: number) => 14 + (72 / (m.length - 1)) * i, y = (v: number) => (hi === lo ? 50 : 84 - ((v - lo) / (hi - lo)) * 68); return sc([{ k: 'line', pts: m.map((v, i) => [x(i), y(v)] as [number, number]), c: 'mor', w: 5 }, ...m.map((v, i) => shape('daire', 'lacivert', x(i), y(v), 14))]); };

export const muzik: Template[] = [
  { id: 'mu-ince', category: cat, name: 'İnce ve kalın sesler', grades: [1, 2, 3, 4], type: 'single', make({ r, d, n }) {
    const k = d < 2 ? 2 : Math.min(4, n), gap = d < 2 ? 5 : d < 5 ? 2 : 1, hi = r.bool(); const a = r.int(0, 9 - gap * (k - 1)); const ix = r.shuffle(Array.from({ length: k }, (_, i) => a + i * gap)); const best = hi ? Math.max(...ix) : Math.min(...ix);
    return { prompt: `Sesleri dinle. En ${hi ? 'ince' : 'kalın'} ses hangisi?`, play: { type: 'single', options: label(ix.map((i, q) => ({ id: 'abcd'[q], audio: mel([i], 'flut', 0.9) }))) }, answer: 'abcd'[ix.indexOf(best)], explain: ['İnce ses kuş ötüşü gibi tizdir.', 'Kalın ses davul gibi derinden gelir.'], hint: 'Sesleri tek tek dinle ve mırıldanarak karşılaştır.' }; } },
  { id: 'mu-farkli', category: cat, name: 'Farklı sesi bulma', grades: [1, 2, 3, 4], type: 'single', make({ r, d, n }) {
    const k = Math.max(3, Math.min(4, n)), L = d < 2 ? 1 : d < 5 ? 2 : 4; const m = Array.from({ length: L }, () => r.int(0, 9)); let x = near(r, m); while (x.join() === m.join()) x = near(r, m); const q = r.int(0, k - 1);
    return { prompt: 'Hepsini dinle. Hangisi diğerlerinden farklı?', play: { type: 'single', options: label(Array.from({ length: k }, (_, i) => ({ id: 'abcd'[i], audio: mel(i === q ? x : m) }))) }, answer: 'abcd'[q], explain: [`Farklı olan ${q + 1}. ses.`, 'Diğerlerinin melodisi tıpatıp aynı.'], hint: 'Önce ikisini karşılaştır. Aynıysa diğerine geç.' }; } },
  { id: 'mu-es', category: cat, name: 'Ses eşleştirme', grades: [1, 2, 3, 4], type: 'single', make({ r, d, n }) {
    const L = d < 2 ? 2 : d < 5 ? 3 : 5; const m = Array.from({ length: L }, () => r.int(0, 9)); const o = buildOptions(r, { audio: mel(m) }, Array.from({ length: 12 }, () => ({ audio: mel(near(r, m)), why: 'Notalardan biri farklı.' })), Math.min(4, n));
    return { prompt: 'Önce melodiyi dinle. Hangisi aynı melodi?', stimulus: { kind: 'sound', notes: mel(m) }, play: { type: 'single', options: label(o.options) }, answer: o.answer, explain: ['Doğru seçenekteki bütün notalar örnekle aynı.'], hint: 'Melodiyi mırıldan, sonra seçenekleri dinle.' }; } },
  { id: 'mu-ritim', category: cat, name: 'Ritim tekrar etme', grades: [1, 2, 3, 4], type: 'rhythm', noExam: true, make({ r, d }) {
    const k = d < 2 ? 4 : d < 5 ? 5 : d < 8 ? 6 : 7; let iv = Array.from({ length: k - 1 }, () => r.pick([400, 800])); if (new Set(iv).size < 2) iv = [...iv.slice(1), iv[0] === 400 ? 800 : 400]; const beats = [0]; iv.forEach((x) => beats.push(beats.at(-1)! + x));
    return { prompt: 'Ritmi dinle. Sonra davula aynı ritimle vur.', play: { type: 'rhythm', beats }, answer: beats, explain: [`Ritim: ${iv.map((x) => (x === 400 ? 'kısa' : 'uzun')).join(', ')} aralık.`, 'Önemli olan hızın değil, kısa ve uzun aralıkların sırası.'], hint: '"Tak" ve "ta-ak" diyerek ritmi söyle.' }; } },
  { id: 'mu-melodi', category: cat, name: 'Melodi sıralaması', grades: [2, 3, 4], type: 'single', make({ r, d, n }) {
    const L = d < 4 ? 3 : d < 7 ? 4 : 5; const gen = () => { const m = [r.int(2, 7)]; while (m.length < L) { const s = r.pick([-3, -2, 2, 3]), v = m.at(-1)! + s; if (v >= 0 && v <= 9) m.push(v); } return m; }; const sig = (m: number[]) => m.slice(1).map((v, i) => Math.sign(v - m[i])).join(); const a = gen(); const seen = new Set([sig(a)]); const w: number[][] = [];
    for (let i = 0; i < 80; i++) { const x = gen(); if (!seen.has(sig(x))) { seen.add(sig(x)); w.push(x); } } const o = buildOptions(r, { scene: graph(a) }, w.map((x) => ({ scene: graph(x), why: 'Çizgi bir yerde ters yöne gidiyor.' })), Math.min(n, 4));
    return { prompt: 'Melodiyi dinle. Hangi çizgi sesin iniş ve çıkışını gösteriyor?', stimulus: { kind: 'sound', notes: mel(a, 'piyano', 0.6) }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Ses sırasıyla ${sig(a).split(',').map((x) => (x === '1' ? 'inceliyor' : 'kalınlaşıyor')).join(', ')}.`, 'İncelen ses çizgide yukarı, kalınlaşan ses aşağı gider.'], hint: 'Dinlerken elini sesle birlikte yukarı aşağı oynat.' }; } },
  { id: 'mu-calgi', category: cat, name: 'Enstrüman seslerini ayırt etme', grades: [1, 2, 3], type: 'single', make({ r, n }) {
    const T: [Timbre, string, string][] = [['davul', 'davul', 'davul'], ['piyano', 'piyano', 'piyano'], ['can', 'can', 'zil'], ['gitar', 'gitar', 'gitar']]; const a = r.pick(T); const f = (x: (typeof T)[0]) => ({ scene: sc(obj(x[1])), text: x[2] }); const o = buildOptions(r, f(a), r.shuffle(T.filter((x) => x !== a)).map(f), Math.min(4, n)); const b = r.int(1, 4);
    return { prompt: 'Sesi dinle. Bu ses hangi çalgıya benziyor?', stimulus: { kind: 'sound', notes: a[0] === 'davul' ? [0, 0.4, 0.6, 1].map((t) => ({ f: 90, t, d: 0.3, w: 'davul' as Timbre })) : mel([b, b + 2, b + 4], a[0], 0.5) }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Bu ses ${a[2]} sesi.`, 'Sesler bilgisayarda üretildi; gerçek çalgıya benzer ama birebir aynı değildir.'], hint: 'Ses uzun mu sürüyor, hemen mi bitiyor?' }; } },
  { id: 'mu-sirala', category: cat, name: 'Sesleri sıralama', grades: [2, 3, 4], type: 'order', make({ r, d }) {
    const k = d < 5 ? 3 : 4, g = d < 4 ? 3 : 2, a = r.int(0, 9 - g * (k - 1)); const ix = Array.from({ length: k }, (_, i) => a + i * g); const names = r.shuffle(['A', 'B', 'C', 'D'].slice(0, k)); const items = ix.map((i, q) => ({ id: names[q], text: names[q], audio: mel([i], 'flut', 0.8) }));
    return { prompt: 'Sesleri dinle. Kalından inceye doğru sırala.', play: { type: 'order', items: [...items].sort((x, y) => x.id.localeCompare(y.id)) }, answer: items.map((x) => x.id), explain: [`Kalından inceye: ${items.map((x) => x.id).join(', ')}.`], hint: 'Önce en kalın sesi bul, onu başa koy.' }; } },
  { id: 'mu-vurus', category: cat, name: 'Ritim hafızası', grades: [1, 2, 3], type: 'single', make({ r, d, n }) {
    const k = r.int(d < 2 ? 2 : 4, d < 2 ? 5 : 8); let t = 0; const notes: Note[] = []; for (let i = 0; i < k; i++) { notes.push({ f: 90, t, d: 0.25, w: 'davul' }); t += r.pick([0.35, 0.6]); } const o = buildOptions(r, { text: String(k) }, r.shuffle([k + 1, k - 1, k + 2, k - 2]).filter((x) => x > 0).map((x) => ({ text: String(x), why: 'Vuruşlardan biri kaçmış olabilir.' })), n);
    return { prompt: 'Davulu dinle. Kaç kez vuruldu?', stimulus: { kind: 'sound', notes }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Davula ${k} kez vuruldu.`], hint: 'Her vuruşta bir parmağını kaldır.' }; } },
];
