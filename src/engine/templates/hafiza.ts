import type { ColorName, Option, ShapeName, Template } from '../types.ts';
import { distinct, OBJECTS } from '../objects.ts';
import { COLORS, COLOR_TR, SHAPE_TR, buildOptions, cap, obj, sc, shape, text } from '../scene.ts';
import { matrix, scatter, strip } from '../layout.ts';

const cat = 'hafiza' as const;
const SS: ShapeName[] = ['daire', 'kare', 'ucgen', 'yildiz', 'kalp', 'altigen', 'ay', 'arti'];
const ms = (n: number, d: number) => Math.round(1500 + n * (1000 - d * 30));

export const hafiza: Template[] = [
  {
    id: 'me-kart', category: cat, name: 'Görsel hafıza kartları', grades: [1, 2, 3, 4], type: 'cards', noExam: true,
    make({ r, d }) {
      const k = d < 2 ? 3 : d < 4 ? 4 : d < 7 ? 6 : 8; const os = r.sample(distinct(r), k);
      return { prompt: 'Kartları çevir ve aynı resimleri bul.', play: { type: 'cards', faces: os.map((o) => sc(obj(o))), deck: r.shuffle([...os.keys(), ...os.keys()]) }, answer: 'tamam', explain: ['Kartın yerini adıyla birlikte aklında tut: "Kedi sol üstte" gibi.'], hint: 'Açtığın kartların yerini içinden söyle.', time: 40 + k * 10 };
    },
  },
  {
    id: 'me-konum', category: cat, name: 'Konum hafızası', grades: [1, 2, 3, 4], type: 'grid',
    make({ r, d }) {
      const n = d < 3 ? 3 : d < 7 ? 4 : 5, k = d < 1.5 ? 2 : Math.min(8, 3 + Math.floor(d / 2)); const pos = r.sample(Array.from({ length: n * n }, (_, i) => i), k), c = r.pick(COLORS), s = r.pick(SS);
      const cells = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (pos.includes(i * n + j) ? sc(shape(s, c)) : sc([]))));
      return { prompt: 'Şekillerin yerini aklında tut. Sonra aynı kutuları seç.', stimulus: { kind: 'memory', scene: matrix(cells), ms: ms(k, d) }, play: { type: 'grid', rows: n, cols: n, cells: Array(n * n).fill(null), pick: k }, answer: pos.map(String), explain: ['Dolu kutuların birlikte çizdiği biçimi aklında tut.'], hint: `Toplam ${k} kutu doluydu.` };
    },
  },
  {
    id: 'me-sayi', category: cat, name: 'Sayı hafızası', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const k = d < 1.5 ? 3 : Math.min(8, 3 + Math.floor(d / 1.8)); const x = Array.from({ length: k }, () => r.int(1, 9)); const swap = (i: number) => { const y = [...x]; [y[i], y[i + 1]] = [y[i + 1], y[i]]; return y; }; const ch = (i: number) => { const y = [...x]; y[i] = (y[i] % 9) + 1; return y; };
      const w = r.shuffle([...Array.from({ length: k - 1 }, (_, i) => ({ v: swap(i), why: 'İki rakamın yeri değişmiş.' })), ...Array.from({ length: k }, (_, i) => ({ v: ch(i), why: 'Bir rakam farklı.' }))]); const f = (v: number[]) => v.join(' ');
      const o = buildOptions(r, { text: f(x) }, w.map((q) => ({ text: f(q.v), why: q.why })), n);
      return { prompt: 'Sayıları sırasıyla aklında tut. Hangisini gördün?', stimulus: { kind: 'memory', scene: { w: k * 70, h: 100, items: x.map((v, i) => text(v, i * 70 + 35, 52, 58, 'lacivert')) }, ms: ms(k, d) }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Gördüğün sıra: ${f(x)}.`, 'Uzun sayıları ikişerli gruplara bölmek işini kolaylaştırır.'], hint: `İlk rakam ${x[0]} idi.` };
    },
  },
  {
    id: 'me-renk', category: cat, name: 'Renk hafızası', grades: [1, 2, 3, 4], type: 'order',
    make({ r, d }) {
      const k = d < 1.5 ? 3 : d < 5 ? 4 : d < 8 ? 5 : 6; const cs = r.sample(COLORS, k) as ColorName[]; const f = (c: ColorName) => sc(shape('daire', c, 50, 50, 78));
      return { prompt: 'Renklerin sırasını aklında tut. Sonra aynı sıraya diz.', stimulus: { kind: 'memory', scene: strip(cs.map(f)), ms: ms(k, d) }, play: { type: 'order', items: r.shuffle(cs).map((c) => ({ id: c, scene: f(c), text: COLOR_TR[c] })) }, answer: cs, explain: [`Doğru sıra: ${cs.map((c) => COLOR_TR[c]).join(', ')}.`], hint: `İlk renk ${COLOR_TR[cs[0]]} idi.` };
    },
  },
  {
    id: 'me-sekil', category: cat, name: 'Şekil sıralaması', grades: [1, 2, 3], type: 'order',
    make({ r, d }) {
      const k = d < 1.5 ? 3 : d < 5 ? 4 : 5; const ss = r.sample(SS, k), c = r.pick(COLORS);
      return { prompt: 'Şekillerin sırasını aklında tut. Sonra aynı sıraya diz.', stimulus: { kind: 'memory', scene: strip(ss.map((s) => sc(shape(s, c)))), ms: ms(k, d) }, play: { type: 'order', items: r.shuffle(ss).map((s) => ({ id: s, scene: sc(shape(s, c)), text: SHAPE_TR[s] })) }, answer: ss, explain: [`Doğru sıra: ${ss.map((s) => SHAPE_TR[s]).join(', ')}.`], hint: `Sıra ${SHAPE_TR[ss[0]]} ile başlıyordu.` };
    },
  },
  {
    id: 'me-ses', category: cat, name: 'Ses sıralaması', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const k = d < 2 ? 2 : d < 5 ? 3 : 4; const W = { davul: 'davul', can: 'can', flut: 'flut', gitar: 'gitar' } as const; const os: readonly (keyof typeof W)[] = r.yeni ? ['davul', 'can', 'flut', 'gitar'] : ['davul', 'can', 'flut']; const TR = { davul: 'davul', can: 'zil', flut: 'flüt', gitar: 'gitar' }; const ton = r.yeni ? r.pick([0.84, 0.94, 1, 1.12]) : 1;
      let x = Array.from({ length: k }, () => r.pick(os)); if (new Set(x).size < 2) x = [...r.sample(os, 2), ...x].slice(0, k); const all: (typeof x)[] = []; const rec = (p: typeof x) => { if (p.length === k) all.push(p); else os.forEach((o) => rec([...p, o])); }; rec([]);
      const f = (v: typeof x) => ({ text: v.map((q) => TR[q]).join(' → ') }); const dist = (v: typeof x) => v.filter((q, i) => q !== x[i]).length;
      const o = buildOptions(r, f(x), r.shuffle(all.filter((v) => dist(v) > 0)).sort((a, b) => dist(a) - dist(b)).slice(0, 8).map((v) => ({ ...f(v), why: 'Seslerden biri farklı sırada.' })), n);
      return { prompt: 'Sesleri dinle. Hangi sırayla çaldılar?', stimulus: { kind: 'sound', notes: x.map((q, i) => ({ f: q === 'davul' ? 90 : q === 'can' ? 880 * ton : q === 'gitar' ? 260 * ton : 520 * ton, t: i * 0.8, d: 0.6, w: W[q] })) }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Sıra: ${f(x).text}.`, 'Davul kalın ve kısa, zil tiz ve çınlayan, flüt düz ve üfleme bir ses çıkarır.', ...(r.yeni ? ['Gitarın teli çekilir, sesi yavaşça söner.'] : [])], hint: 'Gözlerini kapatıp bir kez daha dinle.' };
    },
  },
  {
    id: 'me-kayip', category: cat, name: 'Kaybolan nesneyi bulma', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const k = Math.min(10, Math.round(3 + d * 0.8)); const os = r.sample(distinct(r), k + 5), W = 420, H = 230; const a = scatter(r, k, W, H, 78, 0.1), b = scatter(r, k - 1, W, H, 78, 0.1); const [x, ...rest] = os.slice(0, k); const f = (o: string) => ({ scene: sc(obj(o)), text: OBJECTS[o].tr });
      const o = buildOptions(r, f(x), [...os.slice(k).map((q) => ({ ...f(q), why: 'Bu nesne ilk resimde yoktu.' }))], n);
      return { prompt: 'Nesnelere iyi bak. Biri kaybolacak. Hangisi kayboldu?', stimulus: { kind: 'memory', scene: { w: W, h: H, items: r.shuffle([x, ...rest]).map((q, i) => obj(q, a[i].x, a[i].y, 56)) }, ms: ms(k, d) }, scene: { w: W, h: H, items: rest.map((q, i) => obj(q, b[i].x, b[i].y, 56)) }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`İlk resimde ${OBJECTS[x].tr} vardı, ikincisinde yok.`], hint: 'Nesneleri gruplayarak hatırla: hayvanlar, taşıtlar...' };
    },
  },
  {
    id: 'me-ters', category: cat, name: 'Çalışma belleği: tersten sıralama', grades: [2, 3, 4], type: 'order',
    make({ r, d }) {
      const k = d < 4 ? 3 : d < 7 ? 4 : 5; const os = r.sample(distinct(r), k); const f = (o: string) => sc(obj(o));
      return { prompt: 'Sırayı aklında tut. Sonra sondan başa doğru, tersten diz.', stimulus: { kind: 'memory', scene: strip(os.map(f)), ms: ms(k, d) + 1000 }, play: { type: 'order', items: r.shuffle(os).map((o) => ({ id: o, scene: f(o), text: OBJECTS[o].tr })) }, answer: [...os].reverse(), explain: [`Tersten sıra: ${[...os].reverse().map((o) => OBJECTS[o].tr).join(', ')}.`], hint: `Son sırada ${OBJECTS[os[k - 1]].tr} vardı. Onunla başla.` };
    },
  },
  {
    id: 'me-yer', category: cat, name: 'Nesnelerin yerini hatırlama', grades: [2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const R = d < 4 ? 2 : 3, C = 3, N = R * C, os = r.sample(distinct(r), N), q = r.int(0, N - 1); const f = (o: string): Omit<Option, 'id'> => ({ scene: sc(obj(o)), text: OBJECTS[o].tr, why: 'Bu nesne başka bir kutudaydı.' }); const rows = (g: (i: number) => ReturnType<typeof sc> | null) => matrix(Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => g(i * C + j))));
      const o = buildOptions(r, { ...f(os[q]), why: undefined }, r.shuffle(os.filter((_, i) => i !== q)).map(f), n);
      return { prompt: 'Hangi nesne nerede, aklında tut. Soru işaretli kutuda ne vardı?', stimulus: { kind: 'memory', scene: rows((i) => sc(obj(os[i]))), ms: ms(N, d) }, scene: rows((i) => (i === q ? null : sc([]))), play: { type: 'single', options: o.options }, answer: o.answer, explain: [`O kutuda ${OBJECTS[os[q]].tr} vardı.`, cap('nesneleri bir hikâyeyle bağlamak hatırlamayı kolaylaştırır.')], hint: 'Komşu kutulardaki nesneleri düşün.' };
    },
  },
];
