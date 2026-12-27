import type { ColorName, Item, Option, ShapeName, Template } from '../types.ts';
import { distinct, OBJECTS } from '../objects.ts';
import { COLORS, COLOR_TR, SHAPE_TR, buildOptions, cap, obj, sc, shape, text } from '../scene.ts';
import { scatter } from '../layout.ts';

const cat = 'dikkat' as const;
const SS: ShapeName[] = ['daire', 'kare', 'ucgen', 'yildiz', 'kalp', 'altigen', 'ay', 'arti'];

export const dikkat: Template[] = [
  {
    id: 'at-sembol', category: cat, name: 'Sembol bulma', grades: [1, 2, 3, 4], type: 'grid',
    make({ r, d }) {
      const [R, C] = d < 2 ? [3, 4] : d < 4 ? [4, 5] : d < 7 ? [5, 6] : [6, 7]; const N = R * C, k = r.int(Math.max(3, Math.floor(N * 0.18)), Math.floor(N * 0.28));
      const L = r.pick(d < 4 ? [['A', 'V', 'N', 'M'], ['O', 'S', 'E', 'T'], ...(r.yeni ? [['K', 'L', 'Z', 'B'], ['1', '4', '7', '3'], ['P', 'Y', 'U', 'D'], ['2', '8', '5', '6']] : [])] : [['b', 'd', 'p', 'q'], ['6', '9', '8', '3'], ['m', 'n', 'u', 'h'], ['E', 'F', 'H', 'T'], ...(r.yeni ? [['c', 'ç', 'e', 'o'], ['s', 'ş', 'z', 'g'], ['ı', 'i', 'l', 't'], ['2', '5', '7', '3'], ['K', 'X', 'Y', 'V'], ['O', 'Ö', 'G', 'C']] : [])]); const [t, ...o] = r.shuffle(L);
      const hit = new Set(r.sample(Array.from({ length: N }, (_, i) => i), k));
      return { prompt: `Tablodaki bütün "${t}" sembollerini seç.`, scene: sc(text(t, 50, 52, 64, 'mor')), play: { type: 'grid', rows: R, cols: C, cells: Array.from({ length: N }, (_, i) => sc(text(hit.has(i) ? t : r.pick(o), 50, 52, 56))) }, answer: [...hit].map(String), explain: [`Tabloda ${k} tane "${t}" var.`, 'Satır satır, soldan sağa taramak hiçbirini kaçırmamanı sağlar.'], hint: 'Her satırı bitirmeden alt satıra geçme.' };
    },
  },
  {
    id: 'at-fark', category: cat, name: 'Farkları bulma', grades: [1, 2, 3, 4], type: 'hotspot',
    make({ r, d }) {
      const n = d < 2 ? 6 : d < 5 ? 9 : 12, k = d < 2 ? 1 : d < 5 ? 2 : 3; const W = 300, H = 260; const pts = scatter(r, n, W, H, n > 9 ? 62 : 74, 0.1); const os = r.sample(distinct(r), n + k);
      const base = pts.map((p, i) => obj(os[i], p.x, p.y, 52)) as Extract<Item, { k: 'obj' }>[];
      const alt = base.map((it, i) => { if (i >= k) return it; const m = d < 3 ? 0 : r.int(0, 2); if (m === 1) { const cc = OBJECTS[it.o].c; return { ...it, c: r.pick(COLORS.filter((c) => c !== cc)), flip: true }; } if (m === 2) return { ...it, size: 30 }; return { ...it, o: os[n + i] }; });
      return { prompt: k === 1 ? 'Alttaki resimde değişen nesneye dokun.' : `İki resim arasında ${k} fark var. Farkları alttaki resimde bul.`, scene: { w: W, h: H, items: base }, play: { type: 'hotspot', scene: { w: W, h: H, items: alt }, spots: pts.map((p, i) => ({ id: String(i), x: p.x, y: p.y, r: 34 })), pick: k }, answer: Array.from({ length: k }, (_, i) => String(i)), explain: ['Aynı köşeden başlayıp iki resmi parça parça karşılaştır.', `Değişen: ${base.slice(0, k).map((b) => OBJECTS[b.o].tr).join(', ')}.`], hint: 'Resmi dört bölgeye ayır, her bölgeyi karşılaştır.' };
    },
  },
  {
    id: 'at-hedef', category: cat, name: 'Renk ve şekil birleşimi seçme', grades: [1, 2, 3, 4], type: 'grid',
    make({ r, d }) {
      const [R, C] = d < 2 ? [3, 3] : d < 5 ? [4, 4] : [5, 6]; const N = R * C, k = r.int(2, Math.max(3, Math.floor(N / 5))); const [t, s2, s3] = r.sample(SS, 3), [c, c2, c3] = r.sample(COLORS, 3) as ColorName[]; const f = d > 6;
      const hit = new Set(r.sample(Array.from({ length: N }, (_, i) => i), k)); const cells = Array.from({ length: N }, (_, i) => {
        if (hit.has(i)) return sc(shape(t, c, 50, 50, 64, { fill: f ? 'outline' : 'solid' }));
        const m = r.int(0, f ? 3 : 2); return sc(m === 0 ? shape(t, r.pick([c2, c3]), 50, 50, 64, { fill: f && r.bool() ? 'outline' : 'solid' }) : m === 1 ? shape(r.pick([s2, s3]), c, 50, 50, 64, { fill: f && r.bool() ? 'outline' : 'solid' }) : m === 2 ? shape(r.pick([s2, s3]), r.pick([c2, c3]), 50, 50, 64) : shape(t, c, 50, 50, 64));
      });
      const p = `${f ? 'içi boş ' : ''}${COLOR_TR[c]} ${SHAPE_TR[t]}`; return { prompt: `Bütün ${p} şekillerini seç.`, scene: sc(shape(t, c, 50, 50, 74, { fill: f ? 'outline' : 'solid' })), play: { type: 'grid', rows: R, cols: C, cells }, answer: [...hit].map(String), explain: [`${cap(p)} şekillerinden ${k} tane var.`, 'Rengi ve şekli aynı anda uymalı.'], hint: 'Önce şekli bul, sonra rengini kontrol et.' };
    },
  },
  {
    id: 'at-esle', category: cat, name: 'Hızlı eşleştirme', grades: [1, 2, 3], type: 'match',
    make({ r, d }) {
      const k = d < 2 ? 3 : d < 4 ? 4 : 5; const s = r.sample(SS, 3), c = r.sample(COLORS, 3); const all = s.flatMap((a) => c.map((b) => ({ a, b }))); const xs = r.sample(all, k); const f = (x: { a: ShapeName; b: ColorName }, sz: number) => sc(shape(x.a, x.b, 50, 50, sz));
      return { prompt: 'Aynı renk ve şekildeki kartları eşleştir.', play: { type: 'match', left: xs.map((x, i) => ({ id: 'l' + i, scene: f(x, 74) })), right: r.shuffle(xs.map((x, i) => ({ id: 'r' + i, scene: f(x, 48) }))) }, answer: Object.fromEntries(xs.map((_, i) => ['l' + i, 'r' + i])), explain: ['Büyüklük farklı olabilir; renk ve şekil aynı olmalı.'], hint: 'Soldan bir karta, sonra sağdaki eşine dokun.' };
    },
  },
  {
    id: 'at-degisen', category: cat, name: 'Değişen nesneyi bulma', grades: [2, 3, 4], type: 'hotspot',
    make({ r, d }) {
      const n = d < 4 ? 5 : d < 7 ? 7 : 9; const W = 420, H = 260, pts = scatter(r, n, W, H, 80, 0.1), os = r.sample(distinct(r), n + 1); const a = pts.map((p, i) => obj(os[i], p.x, p.y, 58)); const b = a.map((x, i) => (i ? x : obj(os[n], pts[0].x, pts[0].y, 58)));
      return { prompt: 'Resme iyi bak. Birazdan bir nesne değişecek. Değişene dokun.', stimulus: { kind: 'memory', scene: { w: W, h: H, items: a }, ms: 3500 + n * 500 }, play: { type: 'hotspot', scene: { w: W, h: H, items: b }, spots: pts.map((p, i) => ({ id: String(i), x: p.x, y: p.y, r: 38 })), pick: 1 }, answer: ['0'], explain: [`Önce ${OBJECTS[os[0]].tr} vardı, yerine ${OBJECTS[os[n]].tr} geldi.`], hint: 'Bakarken nesnelerin adını içinden söyle.' };
    },
  },
  {
    id: 'at-say', category: cat, name: 'Seçici sayma', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const k = r.int(d < 2 ? 3 : 5, d < 2 ? 6 : d < 5 ? 9 : 13), o = Math.round(k * (0.6 + d * 0.08)); const [t, a, b] = r.sample(distinct(r), 3); const pts = scatter(r, k + o, 460, 280, k + o > 20 ? 54 : 64, 0.12);
      const items = pts.map((p, i) => obj(i < k ? t : r.pick([a, b]), p.x, p.y, 42, { c: d > 5 ? OBJECTS[t].c : undefined, rot: d > 3 ? r.pick([-20, 0, 20]) : 0 }));
      const op = buildOptions(r, { text: String(k) }, r.shuffle([k - 1, k + 1, k + 2, k - 2, k + 3]).filter((x) => x > 0).map((x) => ({ text: String(x), why: 'Sayarken bir nesne atlanmış ya da iki kez sayılmış olabilir.' })), n);
      return { prompt: `Resimde kaç tane ${OBJECTS[t].tr} var?`, scene: { w: 460, h: 280, items }, play: { type: 'single', options: op.options }, answer: op.answer, explain: [`Resimde ${k} tane ${OBJECTS[t].tr} var.`, 'Saydığın nesneyi parmağınla işaretlersen iki kez saymazsın.'], hint: 'Bir köşeden başla ve sırayla ilerle.' };
    },
  },
  {
    id: 'at-ip', category: cat, name: 'Karışık ipleri takip etme', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const k = Math.max(3, Math.min(5, n)); const perm = r.shuffle(Array.from({ length: k }, (_, i) => i)); if (perm.every((x, i) => x === i)) perm.reverse(); const q = r.int(0, k - 1); const os = r.sample(distinct(r), k), H = k * 62, y = (i: number) => i * 62 + 31;
      const mids = d < 2 ? 1 : d < 5 ? 2 : 3; const cols: ColorName[] = d < 3 ? r.sample(COLORS, k) : Array(k).fill('lacivert') as ColorName[]; const ms = Array.from({ length: mids }, () => r.shuffle(Array.from({ length: k }, (_, i) => i)));
      const items: Item[] = [];
      for (let i = 0; i < k; i++) { items.push({ k: 'line', pts: [[50, y(i)], ...ms.map((m, j) => [50 + (360 / (mids + 1)) * (j + 1), y(m[i])] as [number, number]), [410, y(perm[i])]], c: cols[i], w: 5, smooth: true }); items.push(shape('daire', 'mor', 28, y(i), 40), text(i + 1, 28, y(i), 22, 'beyaz')); }
      os.forEach((o, i) => items.push(obj(o, 438, y(i), 46)));
      const mk = (o: string): Omit<Option, 'id'> => ({ scene: sc(obj(o)), text: OBJECTS[o].tr }); const op = buildOptions(r, mk(os[perm[q]]), r.shuffle(os.filter((_, i) => i !== perm[q])).map(mk), Math.min(n, k));
      return { prompt: `${q + 1} numaralı ip hangi resme gidiyor?`, scene: { w: 466, h: H, items }, play: { type: 'single', options: op.options }, answer: op.answer, explain: ['İpler kesişince yön değiştirmez, kıvrılarak devam eder.', `${q + 1} numaralı ip ${OBJECTS[os[perm[q]]].tr} resmine ulaşıyor.`], hint: 'İpi parmağınla yavaşça takip et.' };
    },
  },
  {
    id: 'at-bardak', category: cat, name: 'Hareketli hedefi takip etme', grades: [1, 2, 3, 4], type: 'cups',
    make({ r, d }) {
      const cups = d < 5 ? 3 : 4, start = r.int(0, cups - 1), n = Math.round(3 + d * 0.7); const swaps = Array.from({ length: n }, () => r.sample(Array.from({ length: cups }, (_, i) => i), 2) as [number, number]); let p = start; swaps.forEach(([a, b]) => { p = p === a ? b : p === b ? a : p; });
      const o = r.pick(r.yeni ? distinct(r) : ['elma', 'balik', 'kupa', 'anahtar', 'kurabiye']);
      return { prompt: `Bardaklar yer değiştirecek. Sonunda ${OBJECTS[o].tr} hangi bardağın altında?`, play: { type: 'cups', cups, start, swaps, o }, answer: String(p), explain: ['Yalnızca hedef bardağı izle, diğerlerine bakma.', `Nesne ${p + 1}. bardağın altında.`], hint: 'Gözünü hedef bardaktan ayırma.' };
    },
  },
];
