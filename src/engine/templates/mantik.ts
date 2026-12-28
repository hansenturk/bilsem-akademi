import type { ColorName, Ctx, Fill, Option, Scene, ShapeName, Template } from '../types.ts';
import { Reject } from '../types.ts';
import { GROUP_TR, OBJECTS, byGroup } from '../objects.ts';
import { COLORS, COLOR_TR, FILLS, SHAPE_TR, buildOptions, cap, obj, sc, shape } from '../scene.ts';
import { NEDEN2, NEDEN_YAKIN, PARCA2, onar, wide } from '../icerik.ts';
import { matrix, strip } from '../layout.ts';

const cat = 'mantik' as const;
const BASIC: ShapeName[] = ['daire', 'kare', 'ucgen', 'yildiz', 'kalp', 'altigen', 'ay', 'damla', 'arti'];
const DIR: ShapeName[] = ['ok', 'damla', 'ay', 'yarimdaire', 'kalp'];

export interface Fig { s: ShapeName; c: ColorName; f: Fill; rot: number; n: number; size: number }
export const drawFig = (g: Fig): Scene => {
  const sz = g.size * (g.n === 1 ? 1 : g.n === 2 ? 0.62 : 0.55);
  const pos = [[[50, 50]], [[28, 50], [72, 50]], [[50, 28], [28, 70], [72, 70]], [[28, 28], [72, 28], [28, 72], [72, 72]], [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]]][g.n - 1];
  return sc(pos.map(([x, y]) => shape(g.s, g.c, x, y, g.n === 5 ? sz * 0.8 : sz, { rot: g.rot, fill: g.f })));
};
const optFig = (g: Fig, why?: string) => ({ scene: drawFig(g), why });
type Attr = 's' | 'c' | 'f' | 'rot' | 'n';
const ATTR_TR: Record<Attr, string> = { s: 'şekil', c: 'renk', f: 'iç dolgu', rot: 'yön', n: 'sayı' };

export const mantik: Template[] = [
  {
    id: 'lo-dizi', category: cat, name: 'Şekil dizileri', grades: [1, 2, 3], type: 'single',
    make({ r, d, n }) {
      const pat = d < 1.5 ? [0, 1] : d < 3 ? r.pick([[0, 1, 2], [0, 0, 1], [0, 1, 1]]) : d < 5 ? r.pick([[0, 1, 2, 1], [0, 0, 1, 2], [0, 1, 2, 3]]) : r.pick([[0, 1, 0, 2], [0, 1, 1, 2, 2], [0, 0, 1, 2, 3]]);
      const ss = r.sample(BASIC, 5), cs = r.sample(COLORS, 5);
      const len = pat.length * 2 + r.int(1, Math.min(2, pat.length));
      const cell = (i: number) => sc(shape(ss[pat[i % pat.length]], cs[pat[i % pat.length]]));
      const missing = d < 4 ? len - 1 : r.int(pat.length, len - 1); const a = pat[missing % pat.length];
      const wrong = r.shuffle([...new Set([0, 1, 2, 3, 4])].filter((x) => x !== a)).sort((x, y) => Number(pat.includes(y)) - Number(pat.includes(x))).map((x) => ({ scene: sc(shape(ss[x], cs[x])), why: pat.includes(x) ? 'Bu şekil dizide var ama sırası burada değil.' : 'Bu şekil dizide hiç yok.' }));
      const o = buildOptions(r, { scene: cell(missing) }, wrong, n);
      return { prompt: 'Soru işaretinin yerine hangisi gelmeli?', scene: strip(Array.from({ length: len }, (_, i) => (i === missing ? null : cell(i)))), play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Dizide ${pat.length} şekillik bir grup tekrar ediyor.`, `Sıradaki şekil: ${COLOR_TR[cs[a]]} ${SHAPE_TR[ss[a]]}.`], hint: 'Diziyi baştan sesli söyle. Nerede başa dönüyor?' };
    },
  },
  {
    id: 'lo-renk', category: cat, name: 'Renk örüntüleri', grades: [1, 2, 3], type: 'color',
    make({ r, d, n }) {
      const pat = d < 2 ? r.pick([[0, 1], [0, 0, 1]]) : d < 4 ? r.pick([[0, 1, 2], [0, 1, 1, 2]]) : r.pick([[0, 1, 2, 1, 3], [0, 0, 1, 2, 2], [0, 1, 2, 3]]);
      const cs = r.sample(COLORS, 5); const len = pat.length * 2 + r.int(1, pat.length); const a = pat[(len - 1) % pat.length];
      const opts = r.shuffle([cs[a], ...[0, 1, 2, 3, 4].filter((x) => x !== a).sort((x, y) => Number(pat.includes(y)) - Number(pat.includes(x))).slice(0, n - 1).map((x) => cs[x])]);
      return { prompt: 'Boncuk dizisinde sıradaki renk hangisi?', scene: strip(Array.from({ length: len }, (_, i) => (i === len - 1 ? null : sc(shape('daire', cs[pat[i % pat.length]], 50, 50, 78))))), play: { type: 'color', options: opts }, answer: cs[a], explain: [`Renkler ${pat.length} boncukta bir başa dönüyor.`, `Sıradaki boncuk ${COLOR_TR[cs[a]]}.`], hint: 'Renkleri sırayla yüksek sesle söyle.' };
    },
  },
  {
    id: 'lo-yon', category: cat, name: 'Dönen şekil dizileri', grades: [2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const s = r.pick(DIR), c = r.pick(COLORS), r0 = r.int(0, 3) * 90; const len = d < 4 ? 5 : 6;
      const step = d < 4 ? r.pick([90, -90]) : d < 6 ? r.pick([45, -45, 135]) : 0;
      const alt: [number, number] = r.pick([[90, 45], [45, 90], [-90, 45], [90, -45]]);
      const rotAt = (i: number) => (step ? r0 + step * i : r0 + Math.ceil(i / 2) * alt[0] + Math.floor(i / 2) * alt[1]);
      const cell = (rot: number) => ({ scene: sc(shape(s, c, 50, 50, 66, { rot })) }); const a = rotAt(len - 1);
      const wrong = [{ ...cell(rotAt(len - 2)), why: 'Bu, bir önceki şeklin aynısı; dönmeye devam etmeli.' }, { ...cell(a + 180), why: 'Tam ters yöne bakıyor.' }, ...r.shuffle([45, 90, -45, -90, 135, -135].filter((x) => d >= 4 || x % 90 === 0)).map((q) => ({ ...cell(a + q), why: 'Dönüş miktarı farklı.' }))];
      const o = buildOptions(r, cell(a), wrong, n);
      return { prompt: 'Şekil her adımda dönüyor. Sıradaki hangisi?', scene: strip([...Array.from({ length: len - 1 }, (_, i) => cell(rotAt(i)).scene), null]), play: { type: 'single', options: o.options }, answer: o.answer, explain: [step ? `Şekil her adımda ${Math.abs(step)} derece ${step > 0 ? 'sağa' : 'sola'} dönüyor.` : `Dönüşler sırayla değişiyor: önce ${Math.abs(alt[0])} derece ${alt[0] > 0 ? 'sağa' : 'sola'}, sonra ${Math.abs(alt[1])} derece ${alt[1] > 0 ? 'sağa' : 'sola'}.`, 'Aynı kuralı bir kez daha uygula.'], hint: 'Şeklin ucunun saatin hangi yönünü gösterdiğine bak.' };
    },
  },
  {
    id: 'lo-matris', category: cat, name: 'Mantık matrisi', grades: [2, 3, 4], type: 'single',
    make({ r, d, n }: Ctx) {
      const N = d < 3.5 ? 2 : 3; const k = d < 3.5 ? 2 : d < 6.5 ? 2 : 3;
      const attrs = r.sample((d < 5 ? ['s', 'c', 'f'] : ['s', 'c', 'f', 'n', 'rot']) as Attr[], k);
      const useRot = attrs.includes('rot'); const pool = useRot ? DIR : BASIC;
      if (useRot && attrs.includes('s')) attrs.splice(attrs.indexOf('s'), 1, 'c'), attrs.splice(0, attrs.length, ...new Set(attrs));
      if (attrs.length < 2) attrs.push('f');
      const vals = { s: r.sample(pool, 3), c: r.sample(COLORS, 3), f: r.sample(FILLS, 3), rot: r.sample([0, 90, 180, 270], 3), n: r.pick([[1, 2, 3], [3, 2, 1], [2, 3, 4]]) };
      const modes = r.shuffle(['row', 'col', ...(N === 3 ? ['latin'] : [])] as const); const base: Fig = { s: pool[r.int(0, 4)], c: r.pick(COLORS), f: 'solid', rot: 0, n: 1, size: 66 };
      const idx = (m: string, i: number, j: number) => (m === 'row' ? i : m === 'col' ? j : (i + j) % 3);
      const at = (i: number, j: number): Fig => { const g = { ...base }; attrs.forEach((a, q) => { (g as unknown as Record<Attr, unknown>)[a] = vals[a][idx(modes[q % modes.length], i, j)]; }); return g; };
      const a = at(N - 1, N - 1); const wrong: Omit<Option, 'id'>[] = [];
      for (const q of attrs) for (const v of vals[q].slice(0, N)) if (v !== a[q]) wrong.push(optFig({ ...a, [q]: v }, `${cap(ATTR_TR[q])} kuralı burada tutmuyor.`));
      const near = [at(N - 1, N - 2), at(N - 2, N - 1), at(0, 0)].map((g) => optFig(g, 'Bu şekil başka bir kutudan kopyalanmış.'));
      const o = buildOptions(r, optFig(a), [...r.shuffle(wrong).slice(0, 3), ...r.shuffle([...near, ...wrong])], n);
      return { prompt: 'Tablodaki kuralı bul. Boş kutuya hangisi gelmeli?', scene: matrix(Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => (i === N - 1 && j === N - 1 ? null : drawFig(at(i, j)))))), play: { type: 'single', options: o.options }, answer: o.answer, explain: attrs.map((q, i) => { const m = modes[i % modes.length]; return m === 'row' ? `Aynı satırdaki şekillerde ${ATTR_TR[q]} aynı.` : m === 'col' ? `Aynı sütundaki şekillerde ${ATTR_TR[q]} aynı.` : `Her satırda ve sütunda her ${ATTR_TR[q]} bir kez geçiyor.`; }), hint: 'Önce yalnızca satırlara, sonra yalnızca sütunlara bak.' };
    },
  },
  {
    id: 'lo-neden', category: cat, name: 'Görsel neden-sonuç', grades: [1, 2], type: 'single',
    make({ r, n }) {
      const T: [string, string, string, string][] = [
        ['yagmur', 'semsiye', 'Yağmur yağarken ıslanmamak için hangisini kullanırız?', 'Şemsiye yağmurdan korur.'], ['kilit', 'anahtar', 'Kilitli bir kapıyı açmak için hangisi gerekir?', 'Kilidi anahtar açar.'], ['filiz', 'damlaO', 'Filizin büyümesi için hangisi gerekir?', 'Bitkiler suyla büyür.'],
        ['gunes', 'gozluk', 'Güneş gözümüzü kamaştırınca hangisini takarız?', 'Gözlük gözümüzü güneşten korur.'], ['okul', 'canta', 'Okula giderken kitaplarımızı neyin içinde taşırız?', 'Kitaplar çantada taşınır.'], ['yatak', 'ayD', 'Uyku vakti geldiğinde gökyüzünde ne görürüz?', 'Gece gökyüzünde ay görünür.'],
        ['tavsan', 'havuc', 'Tavşan acıktı. Ona hangisini verelim?', 'Tavşan havuç yer.'], ['kitap', 'lamba', 'Akşam kitap okurken ışık için hangisini açarız?', 'Lamba odayı aydınlatır.'], ['palet', 'firca', 'Boya paletindeki boyayı kâğıda ne ile süreriz?', 'Boya fırçayla sürülür.'],
        ['gemi', 'capa', 'Gemi denizde durmak istiyor. Hangisini atar?', 'Çapa gemiyi yerinde tutar.'], ['agac', 'yaprak', 'Sonbaharda ağaçtan ne dökülür?', 'Sonbaharda yapraklar dökülür.'], ['saat', 'can', 'Çalar saat zamanı gelince hangisi gibi ses çıkarır?', 'Zil gibi çalar.'],
      ];
      const [q, a, p, e, yakin = []] = r.pick<[string, string, string, string, string[]?]>(r.yeni ? [...T, ...NEDEN2] : T); const bad: Record<string, string[]> = { gunes: ['semsiye'], kitap: ['gunes', 'ampul', 'ates'], yatak: ['kar', 'yagmur', 'bulut'], agac: ['elma', 'kiraz', 'muz'], filiz: ['yagmur', 'gunes'], yagmur: ['cadir'] };
      const pool = r.shuffle(['elma', 'araba', 'top', 'gitar', 'pizza', 'makas', 'balik', 'roket', 'davul', 'kupa', 'semsiye', 'anahtar', 'canta', 'televizyon', 'gomlek'].filter((x) => OBJECTS[x] && x !== a && x !== q && !(bad[q] ?? []).includes(x) && !yakin.includes(x) && !(r.duzgun && (NEDEN_YAKIN[a] ?? []).includes(x))));
      const o = buildOptions(r, { scene: sc(obj(a)), text: OBJECTS[a].tr }, pool.map((x) => ({ scene: sc(obj(x)), text: OBJECTS[x].tr })), n);
      return { prompt: p, scene: sc(obj(q)), play: { type: 'single', options: o.options }, answer: o.answer, explain: [e], hint: 'Her seçeneği tek tek dene: işe yarar mı?' };
    },
  },
  {
    id: 'lo-parca', category: cat, name: 'Parça-bütün ilişkileri', grades: [1, 2, 3], type: 'single',
    make({ r, n }) {
      const T: [string, string, string[]][] = [
        ['araba', 'direksiyon', ['yaprak', 'kanat', 'yelken', 'tüy']], ['ucak', 'kanat', ['pedal', 'kök', 'yaprak', 'musluk']], ['agac', 'dal', ['tekerlek', 'düğme', 'kapı', 'pil']], ['kus', 'gaga', ['yaprak', 'direksiyon', 'düğme', 'kök']], ['ev', 'çatı', ['kuyruk', 'pedal', 'kanat', 'yelken']], ['bisiklet', 'pedal', ['çatı', 'gaga', 'kök', 'perde']],
        ['kitap', 'sayfa', ['tekerlek', 'yelken', 'pedal', 'gaga']], ['gitar', 'tel', ['yüzgeç', 'direksiyon', 'pedal', 'çatı']], ['balik', 'yüzgeç', ['gaga', 'tüy', 'tekerlek', 'dal']], ['cicek', 'taç yaprak', ['kuyruk', 'motor', 'cam', 'pedal']], ['saat', 'akrep ve yelkovan', ['kanat', 'pedal', 'kök', 'çatı']], ['gomlek', 'kol', ['tekerlek', 'sayfa', 'kök', 'gaga']], ['tren', 'vagon', ['yaprak', 'sayfa', 'kanat', 'gaga']],
      ];
      const [q, a, w] = r.pick(onar(r, wide(r, T, PARCA2))); const o = buildOptions(r, { text: a }, r.shuffle([...w, 'baloncuk']).map((t) => ({ text: t })), n);
      return { prompt: `Hangisi "${OBJECTS[q].tr}" bütününün bir parçasıdır?`, scene: sc(obj(q)), play: { type: 'single', options: o.options }, answer: o.answer, explain: [`${cap(a)}, ${OBJECTS[q].tr} bütününün bir parçasıdır.`, 'Parça, bütünü oluşturan bölümlerden biridir.'], hint: 'Resmi düşün. Üzerinde neler var?' };
    },
  },
  {
    id: 'lo-sinif', category: cat, name: 'Sınıflandırma', grades: [1, 2, 3], type: 'drag',
    make({ r, d }) {
      const G = d < 2 ? 2 : d < 4.5 ? 2 : 3, per = d < 2 ? 2 : d < 4.5 ? 3 : 2; const gs = r.sample(['meyve', 'hayvan', 'tasit', 'calgi', 'alet', 'mobilya', 'bitki'], G); if (r.duzgun && gs.includes('meyve') && gs.includes('bitki')) throw new Reject('meyve de bitkidir');
      const answer: Record<string, string> = {}; const items: Option[] = [];
      gs.forEach((g) => r.sample(byGroup(g, r).filter((x) => !r.duzgun || (x !== 'lamba' && !(x === 'kurek' && gs.includes('tasit')))), per).forEach((x) => { items.push({ id: x, scene: sc(obj(x)), text: OBJECTS[x].tr }); answer[x] = g; }));
      return { prompt: 'Her resmi ait olduğu gruba yerleştir.', play: { type: 'drag', items: r.shuffle(items), bins: gs.map((g) => ({ id: g, label: GROUP_TR[g] })) }, answer, explain: gs.map((g) => `${GROUP_TR[g]}: ${items.filter((i) => answer[i.id] === g).map((i) => i.text).join(', ')}.`), hint: 'Kendine sor: Bu ne işe yarar, nerede bulunur?' };
    },
  },
  {
    id: 'lo-analoji', category: cat, name: 'Görsel analoji', grades: [2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const k = d < 5 ? 1 : d < 8 ? 2 : 3; const kinds = r.sample(['c', 'f', 'rot', 'n', 'size'] as const, k); const [s1, s2] = r.sample(DIR, 2);
      const [c1, c2, c3] = r.sample(COLORS, 3); const f2 = r.pick(['outline', 'stripe', 'dots'] as Fill[]), rot = r.pick([90, 180, 270]), cnt = r.pick([2, 3]);
      const T: Record<string, (g: Fig) => Fig> = { c: (g) => ({ ...g, c: c3 }), f: (g) => ({ ...g, f: f2 }), rot: (g) => ({ ...g, rot: g.rot + rot }), n: (g) => ({ ...g, n: cnt }), size: (g) => ({ ...g, size: 38 }) };
      const TR: Record<string, string> = { c: `rengi ${COLOR_TR[c3]} oluyor`, f: 'içi değişiyor', rot: `${rot} derece sağa dönüyor`, n: `sayısı ${cnt} oluyor`, size: 'küçülüyor' };
      const all = (g: Fig, ks: readonly string[]) => ks.reduce((x, q) => T[q](x), g); const A: Fig = { s: s1, c: c1, f: 'solid', rot: 0, n: 1, size: 70 }, C: Fig = { ...A, s: s2, c: c2 };
      const ans = all(C, kinds); const others = ['c', 'f', 'rot', 'n', 'size'].filter((x) => !kinds.includes(x as 'c'));
      const wrong = [...kinds.map((q) => optFig(all(C, kinds.filter((x) => x !== q)), 'Değişikliklerden biri eksik kalmış.')), optFig(all(A, kinds), 'Bu, ilk satırın sonucu; ikinci satırın şekli farklı.'), ...r.shuffle(others).map((q) => optFig(all(C, [...kinds, q]), 'Fazladan bir değişiklik yapılmış.')), ...r.shuffle(others).map((q) => optFig(all(C, [q]), 'Farklı bir değişiklik yapılmış.'))];
      const o = buildOptions(r, optFig(ans), wrong, n);
      return { prompt: 'Üst sıradaki değişikliği alt sıradaki şekle uygula. Hangisi olur?', scene: matrix([[drawFig(A), drawFig(all(A, kinds))], [drawFig(C), null]]), play: { type: 'single', options: o.options }, answer: o.answer, explain: [r.duzgun ? `Üst sırada şekil şöyle değişiyor: ${kinds.map((q) => (q === 'rot' && rot === 180 ? 'yarım tur dönüyor' : q === 'n' ? `sayısı ${cnt} oluyor` : TR[q])).join(', ')}.` : `Üst sırada şeklin ${kinds.map((q) => TR[q]).join(', ')}.`, 'Alt sıradaki şekilde de yalnızca bu değişiklik olmalı.'], hint: 'Üstteki iki şekil arasında ne değişti?' };
    },
  },
  {
    id: 'lo-kural', category: cat, name: 'Kurala uygun şekli bulma', grades: [1, 2, 3, 4], type: 'multi',
    make({ r, d }) {
      const cs = r.sample(COLORS, 3), ss = r.sample(BASIC, 3), fs: Fill[] = ['solid', 'outline', 'stripe']; const N = d < 2 ? 4 : d < 5 ? 6 : 8;
      type G = { c: ColorName; s: ShapeName; f: Fill }; const mk = (): G => ({ c: r.pick(cs), s: r.pick(ss), f: d < 5 ? 'solid' : r.pick(fs) });
      const rules: [string, (g: G) => boolean][] = d < 2 ? [[`${cap(COLOR_TR[cs[0]])} olanları seç.`, (g) => g.c === cs[0]], [`Şekli ${SHAPE_TR[ss[0]]} olanları seç.`, (g) => g.s === ss[0]]]
        : d < 5 ? [[`${cap(COLOR_TR[cs[0]])} olmayanları seç.`, (g) => g.c !== cs[0]], [`${cap(COLOR_TR[cs[0]])} olan ama ${SHAPE_TR[ss[0]]} olmayanları seç.`, (g) => g.c === cs[0] && g.s !== ss[0]]]
        : [[`İçi çizgili olan ve ${COLOR_TR[cs[0]]} olmayanları seç.`, (g) => g.f === 'stripe' && g.c !== cs[0]], [`${cap(SHAPE_TR[ss[0]])} ya da içi boş olanları seç.`, (g) => g.s === ss[0] || g.f === 'outline'], [r.duzgun ? `İki tür şekli seç: ${COLOR_TR[cs[0]]} olan ${SHAPE_TR[ss[0]]} şekilleri ve ${SHAPE_TR[ss[0]]} olmayan ama içi dolu şekiller.` : `${cap(SHAPE_TR[ss[0]])} ise ${COLOR_TR[cs[0]]}, değilse içi dolu olanları seç.`, (g) => (g.s === ss[0] ? g.c === cs[0] : g.f === 'solid')]];
      const [p, ok] = r.pick(rules); let gs: G[] = [];
      for (let t = 0; t < 200; t++) { gs = []; const seen = new Set<string>(); for (let q = 0; gs.length < N && q < 200; q++) { const g = mk(), key = JSON.stringify(g); if (!seen.has(key)) { seen.add(key); gs.push(g); } } const h = gs.filter(ok).length; if (gs.length === N && h >= 2 && h <= N - 2) break; gs = []; }
      if (!gs.length) throw new Error('kural: örnek bulunamadı');
      const opts = gs.map((g, i) => ({ id: 'abcdefgh'[i], scene: sc(shape(g.s, g.c, 50, 50, 70, { fill: g.f })), ok: ok(g) }));
      return { prompt: p, play: { type: 'multi', options: opts.map(({ id, scene }) => ({ id, scene })) }, answer: opts.filter((x) => x.ok).map((x) => x.id), explain: ['Her şekle kuralı tek tek sor: Uyuyor mu, uymuyor mu?', `Kurala uyan ${opts.filter((x) => x.ok).length} şekil var.`], hint: 'Kuralı iki parçaya böl.' };
    },
  },
  {
    id: 'lo-coklu', category: cat, name: 'Çok kurallı örüntüler', grades: [3, 4], type: 'single',
    make({ r, d, n }) {
      const len = 6, ps = 2, pc = 3; const useN = r.bool(), ss = r.sample(DIR, 2), cs = r.sample(COLORS, 3), step = r.pick([90, -90]), three = d >= 6;
      const at = (i: number): Fig => ({ s: ss[i % ps], c: cs[i % pc], f: three && !useN ? 'solid' : three ? (i % 2 ? 'outline' : 'solid') : 'solid', rot: useN ? 0 : step * i, n: useN ? (i % 4) + 1 : 1, size: 64 });
      const a = at(len - 1); const wrong = [optFig({ ...a, s: ss[(len - 2) % 2] }, 'Şekil sırası tutmuyor.'), optFig({ ...a, c: cs[(len - 2) % 3] }, 'Renk sırası tutmuyor.'), optFig(useN ? { ...a, n: a.n + 1 } : { ...a, rot: a.rot + 180 }, useN ? 'Sayı kuralı tutmuyor.' : 'Dönüş yönü tutmuyor.'), optFig({ ...a, c: cs[(len - 3) % 3], s: ss[(len - 2) % 2] }, 'Hem renk hem şekil sırası farklı.'), optFig(at(len - 3), 'Bu şekil dizinin daha önceki bir adımı.')];
      const o = buildOptions(r, optFig(a), r.shuffle(wrong), n);
      return { prompt: 'Bu dizide birden fazla kural var. Sıradaki hangisi?', scene: strip([...Array.from({ length: len - 1 }, (_, i) => drawFig(at(i))), null]), play: { type: 'single', options: o.options }, answer: o.answer, explain: ['Şekiller ikişerli tekrar ediyor.', 'Renkler üçerli tekrar ediyor.', useN ? 'Sayı 1, 2, 3, 4 diye artıp başa dönüyor.' : `Şekil her adımda 90 derece ${step > 0 ? 'sağa' : 'sola'} dönüyor.`], hint: 'Kuralları ayrı ayrı takip et: önce şekil, sonra renk.' };
    },
  },
];
