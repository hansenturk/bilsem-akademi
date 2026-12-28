import type { Item, Scene, ShapeName, Template } from '../types.ts';
import { Reject } from '../types.ts';
import type { Rng } from '../rng.ts';
import { COLORS, SHAPE_TR, buildOptions, cap, sc, shape, text } from '../scene.ts';
import { matrix, scatter, strip } from '../layout.ts';

const cat = 'sayisal' as const;
const num = (v: number | string) => sc(text(v, 50, 52, String(v).length > 2 ? 34 : 44, 'lacivert'));
const SS: ShapeName[] = ['daire', 'kare', 'ucgen', 'yildiz', 'kalp', 'altigen'];
type W = { v: number; why?: string };
export const numOpts = (r: Rng, a: number, wrong: W[], n: number) => {
  const near = r.shuffle([1, -1, 2, -2, 10, -10, 3]).map((q) => ({ v: a + q, why: 'İşlemi bir kez daha kontrol et.' }));
  return buildOptions(r, { text: String(a) }, [...wrong, ...near].filter((x) => x.v >= 0 && Number.isInteger(x.v)).map((x) => ({ text: String(x.v), why: x.why })), n);
};
type Seq = { v: number[]; rule: string; traps: W[] };
function makeSeq(r: Rng, d: number, len: number): Seq {
  const kinds = d < 2 ? ['art'] : d < 4 ? ['art', 'azal'] : d < 6 ? ['alt', 'buyu', 'azal'] : ['alt', 'kat', 'ic', 'buyu', 'katart']; const k = r.pick(kinds);
  const mk = (f: (i: number, p: number[]) => number) => { const v: number[] = []; for (let i = 0; i < len; i++) v.push(f(i, v)); return v; };
  if (k === 'art') { const a = r.int(1, r.yeni ? 15 : 9), s = d < 1 ? r.pick(r.yeni ? [1, 2, 5, 10] : [1, 2]) : r.pick([2, 3, 5, 10]); return { v: mk((i) => a + s * i), rule: `Sayılar her adımda ${s} artıyor.`, traps: [{ v: a + s * (len - 1) + 1, why: 'Artış miktarını yeniden say.' }] }; }
  if (k === 'azal') { const s = r.int(2, d < 4 ? 5 : 9), a = s * len + r.int(3, 20); return { v: mk((i) => a - s * i), rule: `Sayılar her adımda ${s} azalıyor.`, traps: [{ v: a - s * (len - 3), why: 'Sayılar artmıyor, azalıyor.' }] }; }
  if (k === 'alt') { const a = r.int(4, 15), p = r.int(3, 8), m = r.int(1, p - 1); const v = mk((i, x) => (i ? x[i - 1] + (i % 2 ? p : -m) : a)); return { v, rule: `Sırayla önce ${p} ekleniyor, sonra ${m} çıkarılıyor.`, traps: [{ v: v[len - 2] + p, why: 'Bu adımda sıra diğer işlemde.' }, { v: v[len - 2] - m, why: 'Bu adımda sıra diğer işlemde.' }] }; }
  if (k === 'buyu') { const a = r.int(1, 9), s = r.int(1, 2); const v = mk((i, x) => (i ? x[i - 1] + s * i : a)); return { v, rule: `Aradaki fark her adımda ${s} büyüyor.`, traps: [{ v: v[len - 2] + s * (len - 2), why: 'Fark sabit kalmıyor, büyüyor.' }] }; }
  if (k === 'kat') { const a = r.int(1, 4), q = len > 5 ? 2 : r.pick([2, 3]); const v = mk((i) => a * q ** i); return { v, rule: `Her sayı bir öncekinin ${q} katı.`, traps: [{ v: v[len - 2] + (v[len - 2] - v[len - 3]), why: 'Sayılar toplanarak değil, katlanarak büyüyor.' }] }; }
  if (k === 'katart') { const a = r.int(1, 4), c = r.int(1, 3); const v = mk((i, x) => (i ? x[i - 1] * 2 + c : a)); return { v, rule: `Her sayının 2 katı alınıp ${c} ekleniyor.`, traps: [{ v: v[len - 2] * 2, why: `${c} eklemeyi unutmuş olabilirsin.` }] }; }
  const a = r.int(1, 9), b = r.int(20, 40), s = r.int(2, 5), t = r.int(1, 4); const v = mk((i) => (i % 2 ? b - t * ((i - 1) / 2) : a + s * (i / 2)));
  return { v, rule: `İç içe iki dizi var: biri ${s} artıyor, diğeri ${t} azalıyor.`, traps: [{ v: v[len - 2] + s, why: 'Yan yana değil, birer atlayarak bak.' }] };
}
const beam = (L: Item[], R: Item[], tilt = 0): Scene => ({ w: 420, h: 220, items: [
  { k: 'line', pts: [[210, 60], [210, 190]], c: 'lacivert', w: 10 }, { k: 'line', pts: [[150, 194], [270, 194]], c: 'lacivert', w: 12 }, { k: 'line', pts: [[70, 60 + tilt], [350, 60 - tilt]], c: 'mor', w: 10 },
  { k: 'line', pts: [[20, 140 + tilt], [150, 140 + tilt]], c: 'turuncu', w: 8 }, { k: 'line', pts: [[270, 140 - tilt], [400, 140 - tilt]], c: 'turuncu', w: 8 },
  { k: 'line', pts: [[70, 60 + tilt], [24, 138 + tilt]], c: 'gri', w: 3 }, { k: 'line', pts: [[70, 60 + tilt], [146, 138 + tilt]], c: 'gri', w: 3 }, { k: 'line', pts: [[350, 60 - tilt], [274, 138 - tilt]], c: 'gri', w: 3 }, { k: 'line', pts: [[350, 60 - tilt], [396, 138 - tilt]], c: 'gri', w: 3 }, ...L, ...R] });
const pan = (xs: (string | [ShapeName, number])[], right: boolean): Item[] => xs.map((x, i) => { const px = (right ? 335 : 85) + (i - (xs.length - 1) / 2) * Math.min(34, 124 / xs.length); return typeof x === 'string' ? text(x, px, 116, 26) : shape(x[0], COLORS[x[1]], px, 118, 32); });

export const sayisal: Template[] = [
  {
    id: 'nu-dizi', category: cat, name: 'Sayı örüntüleri', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) { const len = d < 6 ? 5 : 6, q = makeSeq(r, d, len), a = q.v[len - 1]; const o = numOpts(r, a, q.traps, n); return { prompt: 'Sayı dizisinde sıradaki sayı kaç?', scene: strip([...q.v.slice(0, -1).map(num), null]), play: { type: 'single', options: o.options }, answer: o.answer, explain: [q.rule, `Sıradaki sayı ${a}.`], hint: 'Yan yana iki sayının farkına bak.' }; },
  },
  {
    id: 'nu-eksik', category: cat, name: 'Eksik sayıyı bulma', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) { const len = 6, q = makeSeq(r, d, len), m = r.int(d < 5 ? 1 : 2, len - 2), a = q.v[m]; const o = numOpts(r, a, [{ v: q.v[m - 1] + 1, why: 'Yalnızca bir öncekine bakmak yetmez; kuralı bul.' }, { v: Math.floor((q.v[m - 1] + q.v[m + 1]) / 2), why: 'Ortadaki sayı her zaman tam yarısı olmaz.' }], n); return { prompt: 'Dizide eksik olan sayı kaç?', scene: strip(q.v.map((v, i) => (i === m ? null : num(v)))), play: { type: 'single', options: o.options }, answer: o.answer, explain: [q.rule, `Eksik sayı ${a}.`], hint: 'Kuralı bulduktan sonra iki yandan da kontrol et.' }; },
  },
  {
    id: 'nu-denge', category: cat, name: 'Ağırlık ve denge', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const [a, b, c] = r.sample(SS, 3); const ca = 0, cb = 1, cc = 2;
      if (d < 3) { const k = r.int(2, 4); const m = r.int(1, 2); const ans = k * m; const o = numOpts(r, ans, [{ v: k, why: m > 1 ? `Sol tarafta ${m} şekil var.` : undefined }, { v: k + m, why: 'Toplamak yerine her şekil için ayrı ayrı say.' }], n); const s1 = beam(pan([[a, ca]], false), pan(Array.from({ length: k }, () => [b, cb] as [ShapeName, number]), true)); return { prompt: `Terazi dengede. ${m === 1 ? 'Bir' : 'İki'} ${SHAPE_TR[a]} kaç ${SHAPE_TR[b]} eder?`, scene: s1, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`1 ${SHAPE_TR[a]} = ${k} ${SHAPE_TR[b]}.`, `${m} ${SHAPE_TR[a]} = ${ans} ${SHAPE_TR[b]}.`], hint: 'Terazi dengedeyse iki taraf eşittir.' }; }
      const k = r.int(2, 3), l = r.int(2, d < 6 ? 2 : 3), m = d < 6 ? 1 : 2, ans = k * l * m; const s1 = beam(pan([[a, ca]], false), pan(Array.from({ length: k }, () => [b, cb] as [ShapeName, number]), true)), s2 = beam(pan([[b, cb]], false), pan(Array.from({ length: l }, () => [c, cc] as [ShapeName, number]), true));
      const scene: Scene = { w: 420, h: 440, items: [...s1.items, ...s2.items.map((i) => shiftY(i, 220))] }; const o = numOpts(r, ans, [{ v: k + l, why: 'Toplamak yerine her şeklin karşılığını yerine koy.' }, { v: k * l, why: `Soruda ${m} tane ${SHAPE_TR[a]} soruluyor.` }], n);
      return { prompt: `İki terazi de dengede. ${m === 1 ? 'Bir' : 'İki'} ${SHAPE_TR[a]} kaç ${SHAPE_TR[c]} eder?`, scene, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`1 ${SHAPE_TR[a]} = ${k} ${SHAPE_TR[b]}.`, `1 ${SHAPE_TR[b]} = ${l} ${SHAPE_TR[c]}.`, `${m} ${SHAPE_TR[a]} = ${ans} ${SHAPE_TR[c]}.`], hint: `Üstteki terazide her ${SHAPE_TR[b]} yerine alttakini koy.` };
    },
  },
  {
    id: 'nu-piramit', category: cat, name: 'Matematik piramitleri', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const N = d < 3 ? 2 : d < 7 ? 3 : 4; const base = Array.from({ length: N }, () => r.int(1, d < 3 ? 5 : d < 6 ? 9 : 12)); const rows = [base]; while (rows.at(-1)!.length > 1) { const p = rows.at(-1)!; rows.push(p.slice(1).map((x, i) => x + p[i])); }
      const [qi, qj] = d < 4 ? [N - 1, 0] : [r.int(0, N - 1), 0]; const a = rows[qi][qj]; const hide = new Set([`${qi}-${qj}`]);
      const bw = 84, bh = 58; const items: Item[] = []; rows.forEach((row, i) => row.forEach((v, j) => { const x = (i * bw) / 2 + j * bw, y = (N - 1 - i) * bh, q = hide.has(`${i}-${j}`); items.push({ k: 'rect', x: x + 2, y: y + 2, w: bw - 4, h: bh - 4, c: q ? undefined : 'beyaz', stroke: q ? 'mor' : 'lacivert', r: 8, dash: q }, text(q ? '?' : v, x + bw / 2, y + bh / 2, 28, q ? 'mor' : 'lacivert')); }));
      const nb = rows[qi][1] ?? rows[qi - 1]?.[0] ?? 1; const o = numOpts(r, a, [{ v: qi < N - 1 && qi === 0 ? rows[1][0] + (rows[0][1] ?? 0) : a - 1, why: 'Üstteki kutu, altındaki iki kutunun toplamıdır.' }, { v: Math.abs(a - nb), why: 'Hangi iki kutunun toplandığına bak.' }], n);
      return { prompt: 'Her kutu, altındaki iki kutunun toplamıdır. Soru işareti kaç?', scene: { w: N * bw, h: N * bh, items }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [qi === 0 ? `Üstteki sayıdan yandaki sayıyı çıkar: ${rows[1][0]} − ${rows[0][1]} = ${a}.` : `Alttaki iki sayıyı topla: ${rows[qi - 1][0]} + ${rows[qi - 1][1]} = ${a}.`], hint: qi === 0 ? 'Toplamı biliyorsan eksik parçayı çıkararak bulursun.' : 'Alttaki iki sayıyı topla.' };
    },
  },
  {
    id: 'nu-karsilastir', category: cat, name: 'Sayısal karşılaştırma', grades: [1, 2, 3], type: 'order',
    make({ r, d }) {
      const k = d < 1.5 ? 3 : 4, up = r.bool(); const s = r.pick(SS), c = r.pick(COLORS);
      const vals = d < 3 ? r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], k) : r.sample(Array.from({ length: 16 }, (_, i) => i + 5), k); const sorted = [...vals].sort((a, b) => (up ? a - b : b - a));
      const expr = (v: number) => { const a = r.int(1, v - 1); return r.bool() ? `${a} + ${v - a}` : `${v + a} − ${a}`; };
      const items = vals.map((v) => { if (d >= 3) return { id: String(v), text: expr(v) }; const p = scatter(r, v, 96, 96, 30, 0.05); return { id: String(v), scene: sc(p.map((q) => shape(s, c, q.x + 2, q.y + 2, 22))) }; });
      return { prompt: up ? 'Azdan çoğa doğru sırala.' : 'Çoktan aza doğru sırala.', play: { type: 'order', items: r.shuffle(items) }, answer: sorted.map(String), explain: [`Doğru sıra: ${sorted.join(', ')}.`, d < 3 ? 'Önce her karttaki şekilleri say.' : 'Önce her kartın sonucunu bul.'], hint: up ? 'Önce en azını bul.' : 'Önce en çoğunu bul.' };
    },
  },
  {
    id: 'nu-sembol', category: cat, name: 'Sembollerle işlem', grades: [2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const [a, b, c] = r.sample(SS, 3), cs = r.sample(COLORS, 3); const hi = d < 4 ? 6 : 12; const [x, y, z] = [r.int(1, hi), r.int(1, hi), r.int(1, hi)]; if (x === y || y === z || x === z) throw new Reject('eşit');
      const sh = [a, b, c]; type T = number | string; const lines: T[][] = d < 4 ? [[0, '+', 0, '=', String(2 * x)], [0, '+', 1, '=', String(x + y)]] : [[0, '+', 0, '=', String(2 * x)], [0, '+', 1, '=', String(x + y)], [1, '+', 2, '=', String(y + z)]];
      const ask = d < 4 ? r.pick([[1], [1, 0, 1]]) : d < 7 ? [2] : [0, 2]; const V = [x, y, z]; const ans = ask.reduce((s, i) => s + V[i], 0); const last: T[] = [...ask.flatMap((i, k) => (k ? ['+', i] : [i])), '=', '?'];
      const items = [...lines, last].flatMap((l, row) => l.map((t, i): Item => (typeof t === 'number' ? shape(sh[t], cs[t], 34 + i * 58, 34 + row * 62, 42) : text(t, 34 + i * 58, 34 + row * 62, 32, t === '?' ? 'mor' : 'lacivert'))));
      const o = numOpts(r, ans, [{ v: x, why: `Bu, ${SHAPE_TR[a]} için bulunan sayı.` }, { v: y, why: `Bu, ${SHAPE_TR[b]} için bulunan sayı.` }, { v: x + y, why: 'Bu, ikinci satırın toplamı.' }], n);
      return { prompt: 'Her sembol bir sayıyı gösteriyor. Soru işareti kaç?', scene: { w: Math.max(5, last.length) * 58 + 14, h: (lines.length + 1) * 62 + 8, items }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`${cap(SHAPE_TR[a])} + ${SHAPE_TR[a]} = ${2 * x}, demek ki ${SHAPE_TR[a]} ${x}.`, `${cap(SHAPE_TR[b])} = ${x + y} − ${x} = ${y}.`, ...(d < 4 ? [] : [`${cap(SHAPE_TR[c])} = ${y + z} − ${y} = ${z}.`]), `Sonuç: ${ans}.`], hint: 'İlk satırdan başla: iki aynı sembolün toplamı verilmiş.' };
    },
  },
  {
    id: 'nu-makine', category: cat, name: 'Sayı makinesi', grades: [2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const op = r.pick(d < 4 ? ['+', '-'] : ['*', '*+', '*-']); const k = d < 4 ? r.int(2, 9) : r.int(2, 4), q = r.int(1, 5); const f = (x: number) => (op === '+' ? x + k : op === '-' ? x - k : op === '*' ? x * k : op === '*+' ? x * k + q : x * k - q);
      const xs = r.sample(Array.from({ length: 9 }, (_, i) => i + (op === '-' ? 10 : op === '*-' ? 3 : 1)), 4); const a = f(xs[3]);
      const rule = op === '+' ? `${k} ekliyor` : op === '-' ? `${k} çıkarıyor` : op === '*' ? `${k} ile çarpıyor` : `${k} ile çarpıp ${q} ${op === '*+' ? 'ekliyor' : 'çıkarıyor'}`;
      const items = xs.flatMap((x, i): Item[] => { const y = i * 64; return [{ k: 'rect', x: 2, y: y + 4, w: 80, h: 54, c: 'beyaz', stroke: 'mavi', r: 12 }, text(x, 42, y + 31, 28), { k: 'rect', x: 116, y: y + 4, w: 88, h: 54, c: 'mor', r: 12 }, shape('ok', 'beyaz', 160, y + 31, 32, { rot: 90 }), { k: 'rect', x: 238, y: y + 4, w: 80, h: 54, c: i === 3 ? undefined : 'beyaz', stroke: i === 3 ? 'mor' : 'yesil', r: 12, dash: i === 3 }, text(i === 3 ? '?' : f(x), 278, y + 31, 28)]; });
      const o = numOpts(r, a, [{ v: xs[3] + (f(xs[0]) - xs[0]), why: 'Bu kural yalnızca ilk satırda işe yarıyor.' }, ...(op.length > 1 ? [{ v: xs[3] * k, why: 'Makine çarptıktan sonra bir işlem daha yapıyor.' }] : [])], n);
      return { prompt: 'Makine her sayıya aynı kuralı uyguluyor. Son sayı kaç olur?', scene: { w: 320, h: 256, items }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [r.duzgun && op === '+' ? `Makine her sayıya ${k} ekliyor.` : r.duzgun && op === '-' ? `Makine her sayıdan ${k} çıkarıyor.` : `Makine her sayıyı ${rule}.`, `${xs[3]} girince ${a} çıkar.`], hint: 'Bulduğun kuralı üç satırda da dene.' };
    },
  },
  {
    id: 'nu-kare', category: cat, name: 'Görsel sayı ilişkileri', grades: [3, 4], type: 'single',
    make({ r, d, n }) {
      const g = d < 6 ? 'topla' : r.pick(['topla', 'carp', 'sihir']); let m: number[][];
      if (g === 'sihir') { const k = r.int(0, 9); m = r.pick([[[2, 7, 6], [9, 5, 1], [4, 3, 8]], [[8, 1, 6], [3, 5, 7], [4, 9, 2]], [[4, 9, 2], [3, 5, 7], [8, 1, 6]]]).map((x) => x.map((v) => v + k)); }
      else m = Array.from({ length: 3 }, () => { const a = r.int(2, 9), b = r.int(2, 9); return [a, b, g === 'topla' ? a + b : a * b]; });
      const j = g === 'sihir' ? r.int(0, 2) : d < 6 ? 2 : r.pick([0, 2]), a = m[2][j]; const rule = g === 'topla' ? 'Her satırda ilk iki sayının toplamı üçüncü sayıyı veriyor.' : g === 'carp' ? 'Her satırda ilk iki sayının çarpımı üçüncü sayıyı veriyor.' : `Her satırın ve her sütunun toplamı ${m[0].reduce((x, y) => x + y)} ediyor.`;
      const o = numOpts(r, a, [{ v: m[1][j], why: 'Bu sayı üst satırdan kopyalanmış.' }, { v: g === 'carp' ? m[2][0] + m[2][1] : m[2][(j + 1) % 3], why: 'Kural başka: iki satırda birden dene.' }], n);
      return { prompt: g === 'sihir' ? 'Her satırın ve her sütunun toplamı eşit. Eksik sayı kaç?' : 'Satırlardaki kuralı bul. Eksik sayı kaç?', scene: matrix(m.map((x, i) => x.map((v, q) => (i === 2 && q === j ? null : num(v))))), play: { type: 'single', options: o.options }, answer: o.answer, explain: [rule, `Eksik sayı ${a}.`], hint: 'İlk satırdaki üç sayı arasında nasıl bir ilişki var?' };
    },
  },
  {
    id: 'nu-problem', category: cat, name: 'Mantık problemleri', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const [A, B, C] = r.sample(['Ela', 'Mert', 'Duru', 'Can', 'Zeynep', 'Arda', 'Nehir', 'Efe', 'Defne', 'Poyraz'], 3); const th = r.pick(['bilye', 'kalem', 'çıkartma', 'kurabiye', 'balon']); const thi = !r.duzgun ? th : /[aeıioöuü]$/.test(th) ? `${th}${/[ei]$/.test(th) ? 'si' : 'sı'}` : th === 'balon' ? 'balonu' : `${th}i`, V3 = r.duzgun; type P = [string, number, W[], string[]]; let P: P;
      if (d < 2) { const a = r.int(2, 6), b = r.int(1, 4), t = r.pick([0, 1]); P = t ? [`Sepette ${a + b} ${th} var. ${A} ${b} tanesini aldı. Sepette kaç ${th} kaldı?`, a, [{ v: a + b, why: 'Alınanları çıkarmayı unutma.' }], [`${a + b} − ${b} = ${a}`]] : [`${A} adlı çocuğun ${a} ${thi} var. ${B} ona ${b} tane daha verdi. Şimdi kaç ${thi} oldu?`, a + b, [{ v: a, why: 'Yeni gelenleri de ekle.' }], [`${a} + ${b} = ${a + b}`]]; }
      else if (d < 4) { const a = r.int(4, 12), k = r.int(2, 6); P = r.pick<P>([[V3 ? `${A} adlı çocuğun ${a} ${thi} var. ${B} adlı çocuğun ondan ${k} tane fazla ${thi} var. İkisinin toplam kaç ${thi} var?` : `${A} adlı çocuğun ${a} ${th} var. ${B} ondan ${k} fazlasına sahip. İkisinin toplam kaç ${th} var?`, 2 * a + k, [{ v: a + k, why: `Bu yalnızca ${B} için bulunan sayı.` }], [`${B}: ${a} + ${k} = ${a + k}`, `Toplam: ${a} + ${a + k} = ${2 * a + k}`]], [`Sırada ${A} adlı çocuğun önünde ${a} kişi, arkasında ${k} kişi var. Sırada toplam kaç kişi var?`, a + k + 1, [{ v: a + k, why: `${A} adlı çocuğu saymayı unutma.` }], [`${a} + ${k} + 1 = ${a + k + 1}`]]]); }
      else if (d < 6.5) { const k = r.int(3, 9), t = r.int(2, 4), s = r.int(3, 8); P = r.pick<P>([[`Bir merdivenin ${k + s} basamağı var. ${A} önce ${k} basamak çıktı, sonra ${t - 1} basamak indi. Tepeye kaç basamak kaldı?`, s + t - 1, [{ v: s, why: 'İndiği basamakları da hesaba kat.' }], [`Bulunduğu basamak: ${k} − ${t - 1} = ${k - t + 1}`, `Kalan: ${k + s} − ${k - t + 1} = ${s + t - 1}`]], [V3 ? `Her kutuda ${k} ${th} var. ${A} ${t} kutu aldı, sonra bu kutulardan ${t} ${th} çıkarıp arkadaşına verdi. Geriye kaç ${th} kaldı?` : `Her kutuda ${k} ${th} var. ${A} ${t} kutu aldı ve ${t} tanesini arkadaşına verdi. Kaç ${th} kaldı?`, k * t - t, [{ v: k * t, why: 'Verilenleri çıkarmayı unutma.' }], [`${t} × ${k} = ${k * t}`, `${k * t} − ${t} = ${k * t - t}`]], [`${A}, ${B} adlı çocuktan ${s} yaş büyük. ${B} ${k} yaşında. ${t} yıl sonra ${A} kaç yaşında olur?`, k + s + t, [{ v: k + s, why: 'Aradan geçen yılları da ekle.' }], [`${A} şimdi: ${k} + ${s} = ${k + s}`, `${t} yıl sonra: ${k + s + t}`]]]); }
      else { const heads = r.int(5, 10), cows = r.int(2, heads - 2); const x = r.int(4, 12), y = r.int(2, 5); P = r.pick<P>([[`Çiftlikte tavuklar ve koyunlar var. Toplam ${heads} baş ve ${2 * heads + 2 * cows} ayak sayıldı. Kaç koyun var?`, cows, [{ v: heads - cows, why: 'Bu, tavuk sayısı.' }], [`Hepsi tavuk olsaydı ${2 * heads} ayak olurdu.`, `Fazladan ${2 * cows} ayak var; her koyun 2 fazla ayak demektir.`, `Koyun sayısı: ${cows}`]], [`${A}, ${B} ve ${C} toplam ${3 * x + 3 * y} ${th} topladı. ${B}, ${A} adlı çocuktan ${y} fazla; ${C} ise ${B} adlı çocuktan ${y} fazla topladı. ${A} kaç ${th} topladı?`, x, [{ v: x + y, why: `Bu, ${B} adlı çocuğun topladığı.` }], [`Fazlalıkları çıkar: ${3 * x + 3 * y} − ${3 * y} = ${3 * x}`, `Üçe böl: ${x}`]], [`Bir salyangoz ${x + y} metrelik duvara tırmanıyor. Gündüz ${y + 1} metre çıkıyor, gece ${y} metre kayıyor. Kaçıncı gün tepeye ulaşır?`, x, [{ v: x + y, why: 'Tepeye ulaştığı gün artık kaymaz.' }], [`Her gün net 1 metre yükselir.`, `Son gün ${y + 1} metre birden çıkar: ${x - 1} gün sonra tepeye ${y + 1} metre kalır.`, `Cevap: ${x}. gün`]]]); }
      const o = numOpts(r, P[1], P[2], n); return { prompt: P[0], play: { type: 'single', options: o.options }, answer: o.answer, explain: P[3], hint: 'Soruyu iki kez oku ve küçük bir çizim yap.' };
    },
  },
];
function shiftY(i: Item, dy: number): Item { return i.k === 'line' ? { ...i, pts: i.pts.map(([x, y]) => [x, y + dy] as [number, number]) } : { ...i, y: i.y + dy }; }
