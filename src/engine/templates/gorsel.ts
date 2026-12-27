import type { ColorName, Item, Option, Scene, ShapeName, Template } from '../types.ts';
import { Reject } from '../types.ts';
import type { Rng } from '../rng.ts';
import { distinct, OBJECTS } from '../objects.ts';
import { COLORS, COLOR_TR, SHAPES, SHAPE_TR, buildOptions, cap, obj, sc, sceneKey, shape } from '../scene.ts';
import { scatter } from '../layout.ts';

const cat = 'gorsel' as const;
const NAMED: ShapeName[] = ['daire', 'kare', 'ucgen', 'yildiz', 'kalp', 'altigen', 'ay', 'damla', 'arti'];

/** Dış şekil + iç şekil + küçük nokta: benzer ama ayırt edilebilir bileşik figür */
interface Fig { outer: ShapeName; oc: ColorName; inner: ShapeName; ic: ColorName; rot: number; dot: number }
const fig = (f: Fig): Scene => sc([
  shape(f.outer, f.oc, 50, 50, 84, { fill: 'outline' }),
  shape(f.inner, f.ic, 50, 50, 34, { rot: f.rot }),
  shape('daire', 'siyah', [16, 84, 84, 16][f.dot], [16, 16, 84, 84][f.dot], 12),
]);
const randFig = (r: Rng): Fig => {
  const [oc, ic] = r.sample(COLORS, 2);
  return { outer: r.pick(['daire', 'kare', 'altigen', 'besgen']), oc, inner: r.pick(['ok', 'ucgen', 'kalp', 'yarimdaire', 'ay']), ic, rot: r.int(0, 3) * 90, dot: r.int(0, 3) };
};
const figVariants = (r: Rng, f: Fig): { scene: Scene; why: string }[] => r.shuffle([
  { scene: fig({ ...f, dot: (f.dot + 1) % 4 }), why: 'Siyah noktanın köşesi farklı.' },
  { scene: fig({ ...f, dot: (f.dot + 2) % 4 }), why: 'Siyah noktanın köşesi farklı.' },
  { scene: fig({ ...f, rot: f.rot + 90 }), why: 'İçteki şekil farklı yöne bakıyor.' },
  { scene: fig({ ...f, rot: f.rot + 180 }), why: 'İçteki şekil ters dönmüş.' },
  { scene: fig({ ...f, outer: r.pick((['daire', 'kare', 'altigen', 'besgen'] as ShapeName[]).filter((x) => x !== f.outer)) }), why: 'Dıştaki şekil farklı.' },
  { scene: fig({ ...f, inner: r.pick((['ok', 'ucgen', 'kalp', 'yarimdaire'] as ShapeName[]).filter((x) => x !== f.inner)) }), why: 'İçteki şekil farklı.' },
]);

const silOpt = (o: string) => ({ scene: sc(obj(o, 50, 50, 78, { sil: true })) });

export const gorsel: Template[] = [
  {
    id: 'va-ayni', category: cat, name: 'Aynı şekli bulma', grades: [1, 2], type: 'single',
    make({ r, d, n }) {
      const s = r.pick(SHAPES), c = r.pick(COLORS), rot = d < 2 ? 0 : r.pick([0, 45, 90, 135]);
      const me = sc(shape(s, c, 50, 50, 74, { rot }));
      const wrong = r.shuffle([
        { scene: sc(shape(r.pick(SHAPES.filter((x) => x !== s)), c, 50, 50, 74, { rot })), why: 'Rengi aynı ama şekli farklı.' },
        { scene: sc(shape(r.pick(SHAPES.filter((x) => x !== s)), c, 50, 50, 74)), why: 'Rengi aynı ama şekli farklı.' },
        { scene: sc(shape(s, c, 50, 50, 74, { rot, fill: 'outline' })), why: 'Şekli aynı ama içi boş.' },
        { scene: sc(shape(r.pick(SHAPES.filter((x) => x !== s)), r.pick(COLORS), 50, 50, 74)), why: 'Şekli farklı.' },
      ]);
      const o = buildOptions(r, { scene: me }, wrong, n);
      return { prompt: 'Yukarıdaki şeklin aynısını bul.', scene: me, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Aradığımız şekil: ${COLOR_TR[c]} ${SHAPE_TR[s]}.`, 'Şekli, rengi ve içi aynı olan yalnızca bir seçenek var.'], hint: 'Önce şekle, sonra içinin dolu olup olmadığına bak.' };
    },
  },
  {
    id: 'va-farkli', category: cat, name: 'Farklı şekli bulma', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const total = Math.max(3, n);
      let same: Scene, odd: Scene, msg: string;
      if (d < 3) {
        const [a, b] = r.sample(NAMED, 2), c = r.pick(COLORS);
        same = sc(shape(a, c)); odd = sc(shape(b, c)); msg = `Diğerleri ${SHAPE_TR[a]}, bu ise ${SHAPE_TR[b]}.`;
        const opts = r.shuffle([odd, ...Array(total - 1).fill(same)]).map((scene, i) => ({ id: 'abcdef'[i], scene }));
        return { prompt: 'Diğerlerinden farklı olanı bul.', play: { type: 'single', options: opts }, answer: opts.find((o) => sceneKey(o.scene) === sceneKey(odd))!.id, explain: [msg], hint: 'Hangi şekil arkadaşlarına benzemiyor?' };
      }
      // Hepsi birbirinin döndürülmüş hâli; yalnızca biri ayna görüntüsü ya da farklı iç şekilli
      const c = r.pick(COLORS), base: ShapeName = r.pick(['bayrak', 'simsek']);
      const rots = r.sample(base === 'bayrak' ? [0, 45, 90, 135, 180, 225, 270, 315] : [0, 30, 60, 90, 120, 150], total);
      const opts: Option[] = rots.map((rot, i) => ({ id: 'abcdef'[i], scene: sc(shape(base, c, 50, 50, 74, { rot, flip: i === 0 })) }));
      const mixed = r.shuffle(opts).map((o, i) => ({ o, id: 'abcdef'[i] }));
      return {
        prompt: 'Şekillerin hepsi döndürülmüş. Biri ise ters çevrilmiş. Farklı olanı bul.',
        play: { type: 'single', options: mixed.map(({ o, id }) => ({ ...o, id })) }, answer: mixed.find((m) => m.o === opts[0])!.id,
        explain: ['Şekilleri aklında döndür: biri dışında hepsi üst üste gelir.', 'Farklı olan, aynadaki görüntü gibi ters çevrilmiş. Döndürerek diğerlerine benzemez.'], hint: 'Her şekli aklında aynı yöne çevir.',
      };
    },
  },
  {
    id: 'va-eksik', category: cat, name: 'Eksik parçayı tamamlama', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      // Tekrarlayan kare desen; bir karo eksik
      const size = d < 3 ? 3 : d < 6 ? 4 : 5; const period = d < 4 ? 2 : 3;
      const kinds = r.sample(NAMED, period), cols = r.sample(COLORS, period), diag = d >= 2;
      const at = (i: number, j: number) => ({ s: kinds[(diag ? i + j : j) % period], c: cols[(d >= 5 ? i + 2 * j : diag ? i + j : j) % period] });
      const mi = r.int(0, size - 1), mj = r.int(0, size - 1), u = 300 / size;
      const items: Item[] = [];
      for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
        const x = j * u, y = i * u, q = i === mi && j === mj;
        items.push({ k: 'rect', x: x + 1, y: y + 1, w: u - 2, h: u - 2, c: q ? undefined : 'beyaz', stroke: q ? 'mor' : 'gri', r: 6, dash: q });
        if (!q) { const a = at(i, j); items.push(shape(a.s, a.c, x + u / 2, y + u / 2, u * 0.62)); }
        else items.push({ k: 'text', t: '?', x: x + u / 2, y: y + u / 2, size: u * 0.5, c: 'mor' });
      }
      const a = at(mi, mj);
      const wrong = r.shuffle([
        ...kinds.filter((k) => k !== a.s).map((k) => ({ scene: sc(shape(k, a.c)), why: 'Renk uyuyor ama şekil desene uymuyor.' })),
        ...cols.filter((k) => k !== a.c).map((k) => ({ scene: sc(shape(a.s, k)), why: 'Şekil uyuyor ama renk desene uymuyor.' })),
        ...kinds.filter((k) => k !== a.s).flatMap((k) => cols.filter((q) => q !== a.c).map((q) => ({ scene: sc(shape(k, q)), why: 'Bu karo komşu sıradaki desene ait.' }))),
      ]);
      const extra = r.pick(NAMED.filter((k) => !kinds.includes(k)));
      const o = buildOptions(r, { scene: sc(shape(a.s, a.c)) }, [...wrong, { scene: sc(shape(extra, a.c)), why: 'Bu şekil desende hiç yok.' }], n);
      return { prompt: 'Desendeki eksik karoyu bul.', scene: { w: 300, h: 300, items }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [diag ? 'Desen her satırda bir adım kayarak tekrar ediyor.' : 'Her sütunda aynı şekil tekrar ediyor.', `Boş yere ${COLOR_TR[a.c]} ${SHAPE_TR[a.s]} gelmeli.`], hint: 'Satırları ve sütunları parmağınla takip et.' };
    },
  },
  {
    id: 'va-golge', category: cat, name: 'Gölge eşleştirme', grades: [1, 2, 3], type: 'single',
    make({ r, d, n }) {
      const [me, ...others] = r.sample(distinct(r), 6);
      const wrong: Omit<Option, 'id'>[] = d < 2.5 ? others.map(silOpt) : [
        { scene: sc(obj(me, 50, 50, 78, { sil: true, rot: 180 })), why: 'Gölge baş aşağı duruyor.' }, { scene: sc(obj(me, 50, 50, 78, { sil: true, rot: 90 })), why: 'Gölge yan dönmüş.' }, ...others.map(silOpt)];
      if (d >= 2.5 && ['cam', 'yildiz', 'kiraz'].includes(me)) throw new Reject('simetri');
      const o = buildOptions(r, silOpt(me), wrong, n);
      return { prompt: `Bu ${OBJECTS[me].tr} resminin gölgesi hangisi?`, scene: sc(obj(me)), play: { type: 'single', options: o.options }, answer: o.answer, explain: ['Gölgenin dış çizgisi resmin dış çizgisiyle aynı olmalı.', 'Duruş yönü de aynı olmalı.'], hint: 'Resmin kenarlarını gözünle çiz.' };
    },
  },
  {
    id: 'va-siluet', category: cat, name: 'Silüet tanıma', grades: [1, 2, 3], type: 'match',
    make({ r, d }) {
      const k = d < 2 ? 3 : d < 4 ? 4 : 5; const xs = r.sample(distinct(r), k);
      return {
        prompt: 'Her resmi kendi silüetiyle eşleştir.',
        play: { type: 'match', left: xs.map((x) => ({ id: x, scene: sc(obj(x)) })), right: r.shuffle(xs).map((x) => ({ id: 's-' + x, scene: silOpt(x).scene })) },
        answer: Object.fromEntries(xs.map((x) => [x, 's-' + x])), explain: xs.map((x) => `${cap(OBJECTS[x].tr)} resminin dış çizgisi silüetiyle aynı.`), hint: 'Önce en kolay tanıdığın silüetten başla.',
      };
    },
  },
  {
    id: 'va-gizli', category: cat, name: 'Gizli nesneyi bulma', grades: [1, 2, 3, 4], type: 'hotspot',
    make({ r, d }) {
      const count = Math.min(40, Math.round(10 + d * 3)), pick = d < 3 ? 1 : d < 6 ? 2 : 3;
      const [target, ...rest] = r.sample(distinct(r), 9); const cell = count < 20 ? 78 : 58;
      const pts = scatter(r, count, 480, 340, cell, 0.12);
      const items = pts.map((p, i): Item => obj(i < pick ? target : r.pick(rest), p.x, p.y, cell * r.pick([0.62, 0.72]), { rot: d < 2 ? 0 : r.pick([-30, -15, 0, 15, 30]), c: d > 4 ? OBJECTS[target].c : undefined }));
      return {
        prompt: pick === 1 ? `Resimde gizlenen nesneyi bul ve dokun: ${OBJECTS[target].tr}.` : `Resimde ${pick} tane ${OBJECTS[target].tr} gizlendi. Hepsine dokun.`,
        play: { type: 'hotspot', scene: { w: 480, h: 340, items }, spots: pts.map((p, i) => ({ id: String(i), x: p.x, y: p.y, r: cell / 2 })), pick },
        answer: Array.from({ length: pick }, (_, i) => String(i)), explain: ['Resmi soldan sağa, sıra sıra taramak nesneyi daha kolay bulmanı sağlar.'], hint: 'Gözünle satır satır tara.',
      };
    },
  },
  {
    id: 'va-icice', category: cat, name: 'İç içe geçmiş şekilleri tanıma', grades: [2, 3, 4], type: 'multi',
    make({ r, d }) {
      const k = d < 4 ? 2 : d < 7 ? 3 : 4; const pool: ShapeName[] = ['daire', 'kare', 'ucgen', 'yildiz', 'kalp', 'altigen', 'eskenar', 'ay', 'arti'];
      const xs = r.sample(pool, Math.min(pool.length, k + (d < 4 ? 2 : 2))); const inn = xs.slice(0, k);
      const items = inn.map((s, i) => shape(s, 'lacivert', 130 + [-30, 30, 0, 12][i], 120 + [-14, -8, 30, -30][i], 130 + r.int(-10, 16), { fill: 'outline' }));
      const opts = r.shuffle(xs).map((s) => ({ id: s, scene: sc(shape(s, 'mavi')) }));
      return { prompt: 'Üst üste çizilmiş şekillerin hepsini seç.', scene: { w: 260, h: 240, items }, play: { type: 'multi', options: opts }, answer: inn, explain: ['Resimde şunlar var: ' + inn.map((s) => SHAPE_TR[s]).join(', ') + '.'], hint: `Toplam ${k} şekil üst üste çizildi.` };
    },
  },
  {
    id: 'va-grup', category: cat, name: 'Şekil gruplandırma', grades: [1, 2, 3], type: 'drag',
    make({ r, d }) {
      const by = d < 2 ? 'sekil' : d < 4 ? r.pick(['sekil', 'dolgu']) : 'kose'; const per = d < 2 ? 2 : 3;
      const items: Option[] = []; const answer: Record<string, string> = {}; let bins: { id: string; label: string }[];
      const add = (bin: string, it: Item) => { const id = `i${items.length}`; items.push({ id, scene: sc(it) }); answer[id] = bin; };
      const cs = r.shuffle(COLORS);
      if (by === 'sekil') {
        const [a, b] = r.sample(NAMED, 2); bins = [a, b].map((s) => ({ id: s, label: cap(SHAPE_TR[s]) }));
        [a, b].forEach((s, q) => { for (let i = 0; i < per; i++) add(s, shape(s, cs[(i + q) % 6], 50, 50, [70, 54, 40][i])); });
      } else if (by === 'dolgu') {
        bins = [{ id: 'solid', label: 'İçi dolu' }, { id: 'outline', label: 'İçi boş' }]; const ss = r.shuffle(NAMED);
        bins.forEach((b, q) => { for (let i = 0; i < per; i++) add(b.id, shape(ss[(i + q * 2) % 9], cs[i], 50, 50, 66, { fill: b.id as 'solid' })); });
      } else {
        bins = [{ id: 'k4', label: '4 köşeli' }, { id: 'x', label: '4 köşeli değil' }];
        (['kare', 'yamuk', 'eskenar'] as ShapeName[]).forEach((s, i) => add('k4', shape(s, cs[i], 50, 50, 66)));
        r.sample(['ucgen', 'besgen', 'altigen', 'daire'] as ShapeName[], 3).forEach((s, i) => add('x', shape(s, cs[i + 2], 50, 50, 66)));
      }
      return { prompt: 'Şekilleri doğru kutulara yerleştir.', play: { type: 'drag', items: r.shuffle(items), bins }, answer, explain: ['Renk ve büyüklük seni yanıltmasın; kutunun adındaki özelliğe bak.'], hint: 'Bir şekil seç, sonra kutuya dokun. İstersen sürükleyebilirsin.' };
    },
  },
  {
    id: 'va-yapboz', category: cat, name: 'Yapboz tamamlama', grades: [1, 2, 3, 4], type: 'jigsaw',
    make({ r, d }) {
      const [rows, cols] = d < 2 ? [2, 2] : d < 5 ? [2, 3] : [3, 3]; const W = cols * 100, H = rows * 100;
      const cs = r.sample(COLORS, 5), os = r.sample(distinct(r), rows * cols);
      const items: Item[] = [{ k: 'rect', x: 0, y: 0, w: W, h: H, c: 'beyaz' }, shape('daire', cs[0], W * 0.5, H * 0.5, Math.min(W, H) * 0.9, { fill: 'outline' }), { k: 'line', pts: [[0, H * 0.7], [W * 0.35, H * 0.45], [W * 0.7, H * 0.72], [W, H * 0.4]], c: cs[1], w: 9 }, { k: 'line', pts: [[W * 0.15, 0], [W * 0.55, H]], c: cs[2], w: 7 }];
      for (let i = 0; i < rows * cols; i++) items.push(obj(os[i], (i % cols) * 100 + 50 + r.int(-14, 14), Math.floor(i / cols) * 100 + 50 + r.int(-14, 14), 50));
      const id = Array.from({ length: rows * cols }, (_, i) => i); let start = r.shuffle(id);
      while (start.filter((x, i) => x === i).length > 1) start = r.shuffle(id);
      return { prompt: 'Parçaların yerini değiştirerek resmi tamamla.', play: { type: 'jigsaw', rows, cols, scene: { w: W, h: H, items }, start }, answer: id, explain: ['Kenarlardan geçen çizgiler komşu parçada devam eder.'], hint: 'Çizgilerin nerede devam ettiğine bak.', time: 60 + d * 8 };
    },
  },
  {
    id: 'va-benzer', category: cat, name: 'Benzer şekilleri ayırt etme', grades: [2, 3, 4], type: 'single',
    make({ r, n }) {
      const f = randFig(r); const o = buildOptions(r, { scene: fig(f) }, figVariants(r, f), n);
      return { prompt: 'Seçeneklerden hangisi bu şeklin tıpatıp aynısı?', scene: fig(f), play: { type: 'single', options: o.options }, answer: o.answer, explain: ['Üç şeyi sırayla kontrol et: dış şekil, iç şeklin yönü, siyah noktanın köşesi.', 'Üçü de aynı olan tek seçenek doğru cevap.'], hint: 'Siyah nokta hangi köşede?' };
    },
  },
];
