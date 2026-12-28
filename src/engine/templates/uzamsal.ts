import type { ColorName, Item, Option, Scene, ShapeName, SolidName, Template } from '../types.ts';
import { Reject } from '../types.ts';
import type { Rng } from '../rng.ts';
import { COLORS, SHAPE_TR, SOLID_TR, buildOptions, cap, cellsKey, cellsScene, flipCells, isChiral, normCells, randomPoly, rotCells, sc, shape, allRots, type Cells } from '../scene.ts';
import { foldNet, hexominoes, opposite, views } from '../spatial.ts';
import { distinct, OBJECTS } from '../objects.ts';
import { obj } from '../scene.ts';

const cat = 'uzamsal' as const;
const spun = (r: Rng, c: Cells, color: ColorName) => cellsScene(rotCells(c, r.int(1, 3)), color);
/** Bir kareyi oynatarak benzer ama farklı bir parça üretir */
function mutate(r: Rng, c: Cells): Cells {
  for (let t = 0; t < 60; t++) {
    const i = r.int(0, c.length - 1), rest = c.filter((_, j) => j !== i); const [a, b] = r.pick(rest), [dr, dc] = r.pick([[0, 1], [1, 0], [0, -1], [-1, 0]]);
    const x: Cells = [...rest, [a + dr, b + dc]]; if (new Set(x.map(String)).size !== c.length) continue;
    const seen = [x[0]]; for (let k = 0; k < seen.length; k++) x.forEach((y) => { if (!seen.includes(y) && Math.abs(y[0] - seen[k][0]) + Math.abs(y[1] - seen[k][1]) === 1) seen.push(y); });
    if (seen.length === c.length && !allRots(c).includes(cellsKey(x))) return normCells(x);
  }
  throw new Reject('mutate');
}
const chiralPoly = (r: Rng, n: number) => { for (let t = 0; t < 200; t++) { const c = randomPoly(r, n); if (isChiral(c) && Math.max(...c.flat()) <= 3) return c; } throw new Reject('chiral'); };
/** Yükseklikler arkadan öne ve sağdan... azalır; böylece her sütunun tepesi görünür */
export function heights(r: Rng, rows: number, cols: number, max: number): number[][] {
  const h = Array.from({ length: rows }, () => Array(cols).fill(0) as number[]);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const lim = Math.min(i ? h[i - 1][j] : max, j ? h[i][j - 1] : max); h[i][j] = i === 0 && j === 0 ? r.int(Math.max(1, max - 1), max) : r.int(i + j < 2 ? Math.min(1, lim) : 0, lim); }
  return h;
}
export const iso = (h: number[][], c: ColorName): Scene => ({ w: 300, h: 260, items: [{ k: 'iso', h, x: 150, y: 150, u: Math.min(44, 210 / (Math.max(h.length, h[0].length) + 1.2)), c }] });
const bars = (v: number[], c: ColorName): Scene => cellsScene(v.flatMap((n, j) => Array.from({ length: n }, (_, i) => [-i, j] as [number, number])), c);
const holeScene = (size: number, holes: [number, number][], fold?: 'v' | 'h' | 'vh'): Scene => {
  const u = 88 / size, items: Item[] = [{ k: 'rect', x: 6, y: 6, w: 88, h: 88, c: fold ? undefined : 'sari', stroke: 'gri', r: 2, dash: !!fold }];
  if (fold) items.push({ k: 'rect', x: 6, y: 6, w: fold.includes('v') ? 44 : 88, h: fold.includes('h') ? 44 : 88, c: 'sari', stroke: 'turuncu', r: 2 });
  holes.forEach(([i, j]) => items.push(shape('daire', 'lacivert', 6 + (j + 0.5) * u, 6 + (i + 0.5) * u, u * 0.55)));
  return sc(items);
};
export const unfold = (size: number, holes: [number, number][], fold: 'v' | 'h' | 'vh') => {
  let x = holes; if (fold.includes('v')) x = [...x, ...x.map(([i, j]) => [i, size - 1 - j] as [number, number])]; if (fold.includes('h')) x = [...x, ...x.map(([i, j]) => [size - 1 - i, j] as [number, number])];
  return x;
};

export const uzamsal: Template[] = [
  {
    id: 'sp-dondur', category: cat, name: 'Şekil döndürme', grades: [1, 2, 3, 4], type: 'rotate',
    make({ r, d }) {
      const step = d < 3 ? 90 : 45; const s: ShapeName = r.pick(d < 3 ? ['ok', 'damla', 'kalp', 'ay'] : ['ok', 'bayrak', 'yamuk', 'yarimdaire', 'ay', 'bayrak']); const c = r.pick(COLORS);
      const target = r.int(0, 360 / step - 1) * step; let start = target; while (start === target) start = r.int(0, 360 / step - 1) * step;
      return { prompt: 'Alttaki şekli döndür. Üstteki örnekle aynı duruma getir.', scene: sc(shape(s, c, 50, 50, 74, { rot: target })), play: { type: 'rotate', item: shape(s, c, 50, 50, 74), start, step }, answer: target, explain: [`${cap(SHAPE_TR[s])} şeklinin ucunun gösterdiği yöne bak.`, `Her dokunuşta şekil ${step} derece döner.`], hint: 'Önce şeklin sivri ucunu ya da çubuğunu eşleştir.' };
    },
  },
  {
    id: 'sp-donmus', category: cat, name: 'Döndürülmüş şekli tanıma', grades: [2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const p = chiralPoly(r, d < 4 ? 4 : d < 7 ? 5 : 6), c = r.pick(COLORS); const f = flipCells(p);
      const wrong = [{ scene: spun(r, f, c), why: 'Bu, şeklin aynadaki görüntüsü. Döndürerek elde edilmez.' }, ...Array.from({ length: 8 }, () => ({ scene: spun(r, mutate(r, p), c), why: 'Karelerden biri farklı yerde.' }))];
      const keys = new Set(allRots(p)); if (wrong.some((w) => w.scene.items[0].k === 'cells' && keys.has(cellsKey(w.scene.items[0].cells)))) throw new Reject('ikiz');
      const o = buildOptions(r, { scene: spun(r, p, c) }, wrong, n);
      return { prompt: 'Hangisi bu şeklin döndürülmüş hâlidir?', scene: cellsScene(p, c), play: { type: 'single', options: o.options }, answer: o.answer, explain: ['Şekli bir kâğıt parçası gibi masada çevir; ters yüz etme.', 'Karelerin birbirine göre yeri değişmeyen seçenek doğru.'], hint: 'Köşeden köşeye kareleri say.' };
    },
  },
  {
    id: 'sp-ayna', category: cat, name: 'Ayna görüntüsü', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      let me: Scene, mir: Scene, wrong: Omit<Option, 'id'>[];
      if (d < 3) {
        const c = r.pick(COLORS), rot = r.pick([45, 90, 135, 225, 270]); const s: ShapeName = r.pick(['ok', 'damla', 'ay']);
        // Bu şekillerin kendi dikey (ok, damla) ya da yatay (ay) ekseni var
        const base = s === 'ay' ? 180 : 0; const m = (x: number) => sc(shape(s, c, 50, 50, 70, { rot: x }));
        me = m(rot); mir = m(base - rot); wrong = [{ scene: m(rot), why: 'Bu görüntü hiç ters dönmemiş.' }, ...r.shuffle([90, 180, 270, 45]).map((q) => ({ scene: m(base - rot + q), why: 'Şekil dönmüş ama aynadaki gibi değil.' }))];
      } else {
        const p = chiralPoly(r, d < 6 ? 4 : 5), c = r.pick(COLORS); me = cellsScene(p, c); mir = cellsScene(flipCells(p), c);
        wrong = [{ scene: me, why: 'Bu görüntü hiç ters dönmemiş.' }, { scene: cellsScene(rotCells(p, 2), c), why: 'Bu, baş aşağı döndürülmüş hâli.' }, ...r.shuffle([cellsScene(rotCells(flipCells(p), 2), c), cellsScene(rotCells(p, 1), c), cellsScene(rotCells(flipCells(p), 1), c)]).map((scene) => ({ scene, why: 'Alt ve üst taraf yer değiştirmiş.' }))];
      }
      const o = buildOptions(r, { scene: mir }, wrong, n);
      return { prompt: 'Şeklin sağına bir ayna koyduk. Aynada nasıl görünür?', scene: { w: 230, h: 100, items: [...me.items, { k: 'line', pts: [[115, 4], [115, 96]], c: 'turkuaz', w: 6 }, { k: 'rect', x: 130, y: 5, w: 90, h: 90, stroke: 'mor', r: 14, dash: true }, { k: 'text', t: '?', x: 175, y: 50, size: 44, c: 'mor' }] }, play: { type: 'single', options: o.options }, answer: o.answer, explain: ['Aynada sağ ile sol yer değiştirir, yukarı ile aşağı aynı kalır.'], hint: 'Aynaya yakın olan kenar, aynada da aynaya yakındır.' };
    },
  },
  {
    id: 'sp-simetri', category: cat, name: 'Simetri tamamlama', grades: [2, 3, 4], type: 'grid',
    make({ r, d }) {
      const n = d < 4 ? 4 : 6, half = n / 2, cnt = d < 4 ? 3 : d < 7 ? 5 : 7; const left = r.sample(Array.from({ length: n * half }, (_, i) => [Math.floor(i / half), i % half] as [number, number]), cnt);
      const fixed = left.map(([i, j]) => i * n + j), ans = left.map(([i, j]) => i * n + (n - 1 - j));
      return { prompt: 'Desen, ortadaki çizginin iki yanında aynı olmalı. Sağ tarafta boyanacak kareleri seç.', play: { type: 'grid', rows: n, cols: n, cells: Array(n * n).fill(null), fixed, pick: cnt }, answer: ans.map(String), explain: ['Kâğıdı ortadan katladığını düşün. Boyalı kareler üst üste gelir.', 'Çizgiye uzaklığı aynı olan kareyi seç.'], hint: 'Her boyalı kare için çizgiye kaç kare uzakta olduğunu say.' };
    },
  },
  {
    id: 'sp-kup-olur', category: cat, name: 'Küp açılımları', grades: [3, 4], type: 'single',
    make({ r, n }) {
      const { valid, invalid } = hexominoes(); const c = r.pick(COLORS), sp = (x: Cells) => ({ scene: cellsScene(rotCells(x, r.int(0, 3)), c) });
      const o = buildOptions(r, sp(r.pick(valid)), r.sample(invalid, 7).map((x) => ({ ...sp(x), why: 'Katlanınca iki yüz üst üste geliyor.' })), n);
      return { prompt: 'Hangi parçayı katlarsak kapalı bir küp olur?', play: { type: 'single', options: o.options }, answer: o.answer, explain: ['Bir kareyi taban yap, diğerlerini sırayla yukarı katla.', 'Altı yüzün hepsi bir kez kapanıyorsa küp olur.'], hint: 'Dört karenin bir köşede birleştiği parçalar küp olmaz.' };
    },
  },
  {
    id: 'sp-kup-karsi', category: cat, name: 'Küpte karşılıklı yüzler', grades: [3, 4], type: 'single',
    make({ r, n }) {
      const net = rotCells(r.pick(hexominoes().valid), r.int(0, 3)), faces = foldNet(net)!; const ss = r.sample(['daire', 'yildiz', 'kalp', 'ucgen', 'ay', 'arti', 'damla'] as ShapeName[], 6), cs = r.shuffle(COLORS);
      const q = r.int(0, 5), a = faces.indexOf(opposite(faces[q])); const H = Math.max(...net.map((x) => x[0])) + 1, W = Math.max(...net.map((x) => x[1])) + 1;
      const items = net.flatMap(([i, j], k): Item[] => [{ k: 'rect', x: j * 62 + 3, y: i * 62 + 3, w: 60, h: 60, c: 'beyaz', stroke: 'lacivert', r: 4 }, shape(ss[k], cs[k], j * 62 + 33, i * 62 + 33, 38)]);
      const near = net.map((c, i) => ({ i, d: Math.abs(c[0] - net[q][0]) + Math.abs(c[1] - net[q][1]) })).filter((x) => x.i !== q && x.i !== a).sort((x, y) => x.d - y.d);
      const o = buildOptions(r, { scene: sc(shape(ss[a], cs[a])) }, near.map(({ i }) => ({ scene: sc(shape(ss[i], cs[i])), why: 'Bu yüz küpte onun komşusu olur.' })), Math.min(n, 5));
      return { prompt: `Bu parça küp olarak katlanıyor. "${SHAPE_TR[ss[q]]}" yüzünün tam karşısına hangi yüz gelir?`, scene: { w: W * 62 + 6, h: H * 62 + 6, items }, play: { type: 'single', options: o.options }, answer: o.answer, explain: ['Düz bir sırada bir kare atlayınca karşı yüze ulaşırsın.', `${cap(SHAPE_TR[ss[q]])} ile ${SHAPE_TR[ss[a]]} karşılıklı yüzlerdir.`], hint: 'Yan yana duran iki yüz hiçbir zaman karşılıklı olmaz.' };
    },
  },
  {
    id: 'sp-katla', category: cat, name: 'Katlama ve açma', grades: [2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const size = 4, fold = d < 5 ? r.pick(['v', 'h'] as const) : r.pick(['vh', 'v', 'h'] as const); const cnt = d < 4 ? 1 : fold === 'vh' ? r.int(1, 2) : 2;
      const area = Array.from({ length: size * size }, (_, i) => [Math.floor(i / size), i % size] as [number, number]).filter(([i, j]) => (!fold.includes('v') || j < 2) && (!fold.includes('h') || i < 2));
      const holes = r.sample(area, cnt), full = unfold(size, holes, fold); const shift = holes.map(([i, j]) => [i, size - 1 - j] as [number, number]);
      const wrong: Omit<Option, 'id'>[] = [{ scene: holeScene(size, holes), why: 'Açılınca öbür katta da delik olmalı.' }, { scene: holeScene(size, [...holes, ...holes.map(([i, j]) => [i, (j + 2) % 4] as [number, number])]), why: 'Delik kaymış; katlama çizgisine uzaklığı aynı olmalı.' }, { scene: holeScene(size, [...holes, ...holes.map(([i, j]) => [(i + 2) % 4, j] as [number, number])]), why: 'Delik kaymış; katlama çizgisine uzaklığı aynı olmalı.' }, { scene: holeScene(size, unfold(size, holes, fold === 'v' ? 'h' : 'v')), why: 'Kâğıt başka yönden açılmış.' }, { scene: holeScene(size, shift), why: 'İlk delik kaybolmuş.' }, { scene: holeScene(size, unfold(size, r.sample(area, cnt), fold)), why: 'Deliğin yeri farklı.' }];
      const norm = (s: Scene) => new Set(s.items.map((x) => JSON.stringify(x))).size; const uniq = (h: [number, number][]) => [...new Map(h.map((x) => [x.join(), x])).values()].sort();
      if (uniq(full).length !== full.length) throw new Reject('çakışan delik'); const good = holeScene(size, full), bad = wrong.filter((w) => norm(w.scene!) === w.scene!.items.length);
      const o = buildOptions(r, { scene: good }, [bad[0], ...r.shuffle(bad.slice(1))], n);
      return { prompt: 'Kâğıt katlandı ve delindi. Açınca nasıl görünür?', scene: holeScene(size, holes, fold), play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Her katta aynı yerden delik açılır; ${fold === 'vh' ? 'dört' : 'iki'} kat olduğu için delik sayısı ${fold === 'vh' ? 'dört katına' : 'iki katına'} çıkar.`, 'Delikler katlama çizgisine göre ayna gibi yerleşir.'], hint: 'Kâğıt kaç kat olmuş?' };
    },
  },
  {
    id: 'sp-cisim', category: cat, name: 'Üç boyutlu nesneleri tanıma', grades: [1, 2, 3], type: 'single',
    make({ r, d, n }) {
      const ALL = Object.keys(SOLID_TR) as SolidName[]; const c = r.pick(COLORS), f = (s: SolidName) => ({ scene: sc({ k: 'solid', s, x: 50, y: 50, size: 78, c } as Item) });
      const Q: Record<SolidName, string[]> = { kup: ['Oyun zarı hangi cisme benzer?', 'Bütün yüzleri kare olan cisim hangisi?', 'Eni, boyu ve yüksekliği eşit olan kutu hangisi?'], kure: ['Futbol topu hangi cisme benzer?', 'Hiç köşesi ve düz yüzü olmayan cisim hangisi?', 'Her yöne yuvarlanabilen cisim hangisi?'], silindir: ['Konserve kutusu hangi cisme benzer?', 'Alt ve üst yüzü daire olan cisim hangisi?', 'Tuvalet kâğıdı rulosu hangi cisme benzer?'], koni: ['Dondurma külahı hangi cisme benzer?', 'Tabanı daire, tepesi sivri olan cisim hangisi?', 'Trafik hunisi hangi cisme benzer?'], piramit: ['Tabanı kare, tepesi sivri olan cisim hangisi?', 'Yan yüzleri üçgen olan cisim hangisi?', 'Mısır’daki büyük taş yapılar hangi cisme benzer?'], prizma: ['Ayakkabı kutusu hangi cisme benzer?', 'Tuğla hangi cisme benzer?', 'Kapalı bir süt kolisi gibi uzun kutu hangisi?'] };
      const a = r.pick(ALL), prompt = r.pick(d < 2 ? [Q[a][0], Q[a][2]] : Q[a]); const o = buildOptions(r, f(a), r.shuffle(ALL.filter((x) => x !== a && !(a === 'kup' && x === 'prizma' && d < 2) && !(a === 'prizma' && x === 'kup' && d < 2))).map(f), n);
      return { prompt, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Doğru cevap ${SOLID_TR[a]}.`, 'Cismin yüzlerini ve köşelerini düşün.'], hint: 'Bu nesneyi elinde tuttuğunu hayal et.' };
    },
  },
  {
    id: 'sp-blok', category: cat, name: 'Blok sayma', grades: [1, 2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const [R, C, M] = d < 2 ? [1, 3, 2] : d < 4 ? [2, 2, 2] : d < 6 ? [2, 3, 3] : d < 8.5 ? [3, 3, 3] : [3, 4, 4]; const h = heights(r, R, C, M), total = h.flat().reduce((a, b) => a + b, 0); if (total < 3) throw new Reject('az');
      const hidden = h.flat().reduce((a, b) => a + Math.max(0, b - 1), 0);
      const o = buildOptions(r, { text: String(total) }, [...(hidden ? [{ text: String(h.flat().filter(Boolean).length), why: 'Yalnızca üstten görünen küpler sayılmış.' }] : []), ...r.shuffle([1, -1, 2, -2]).map((q) => ({ text: String(total + q), why: 'Sayarken bir küp atlanmış ya da iki kez sayılmış olabilir.' })), { text: String(total + 3) }].filter((x) => Number(x.text) > 0), n);
      return { prompt: 'Bu yapıda toplam kaç küp var? Üstteki küplerin altı da küplerle dolu.', scene: iso(h, r.pick(COLORS)), play: { type: 'single', options: o.options }, answer: o.answer, explain: ['Küpleri kule kule say: her kulenin yüksekliğini topla.', `Kuleler: ${h.flat().filter(Boolean).join(' + ')} = ${total}.`], hint: 'Görünmeyen alt küpleri de unutma.' };
    },
  },
  {
    id: 'sp-gorunum', category: cat, name: 'Farklı açılardan görünüm', grades: [3, 4], type: 'single',
    make({ r, d, n }) {
      const h = heights(r, 2 + Number(d > 6), 3, 3), v = views(h), side = d > 5 && r.bool(); const a = side ? v.right : v.front; const c = r.pick(COLORS); if (new Set(a).size < 2) throw new Reject('düz');
      const alt = side ? v.front : v.right; const cand: number[][] = [[...a].reverse(), alt, [...alt].reverse(), ...a.flatMap((x, i) => [1, -1].map((q) => a.map((y, j) => (j === i ? x + q : y))))].filter((x) => x.every((y) => y > 0 && y < 5));
      const o = buildOptions(r, { scene: bars(a, c) }, r.shuffle(cand).map((x) => ({ scene: bars(x, c), why: 'Kulelerin yüksekliği ya da sırası farklı.' })), n);
      const base = iso(h, c); base.items.push({ k: 'text', t: side ? 'sağ' : 'ön', x: side ? 262 : 40, y: 232, size: 22, c: 'lacivert' });
      return { prompt: side ? 'Bu yapıya sağdan bakınca nasıl görünür?' : 'Bu yapıya önden bakınca nasıl görünür?', scene: base, play: { type: 'single', options: o.options }, answer: o.answer, explain: ['Aynı hizadaki kulelerden yalnızca en yükseği görünür.', `Bu yönden bakınca soldan sağa yükseklikler: ${a.filter((x) => x > 0).join(', ')}.`], hint: 'Her sıra için en yüksek kuleyi bul.' };
    },
  },
  {
    id: 'sp-birlestir', category: cat, name: 'Parçaları birleştirme', grades: [2, 3, 4], type: 'single',
    make({ r, d, n }) {
      const R = d < 4 ? 3 : 4, C = d < 7 ? 3 : 4, k = d < 4 ? 3 : d < 7 ? 4 : 5; let piece: Cells = [[r.int(0, R - 1), r.int(0, C - 1)]];
      for (let t = 0; t < 200 && piece.length < k; t++) { const [a, b] = r.pick(piece), [dr, dc] = r.pick([[0, 1], [1, 0], [0, -1], [-1, 0]]); const q: [number, number] = [a + dr, b + dc]; if (q[0] >= 0 && q[1] >= 0 && q[0] < R && q[1] < C && !piece.some((x) => x[0] === q[0] && x[1] === q[1])) piece = [...piece, q]; }
      const rest: Cells = []; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (!piece.some((x) => x[0] === i && x[1] === j)) rest.push([i, j]);
      const c = r.pick(COLORS), turned = (p: Cells) => ({ scene: cellsScene(p, c) }); const wrong = [...(isChiral(piece) ? [{ ...turned(flipCells(piece)), why: 'Bu parça ters çevrilmiş; döndürmeden yerine oturmaz.' }] : []), ...Array.from({ length: 10 }, () => ({ ...turned(mutate(r, piece)), why: 'Bu parça boşluğa oturmuyor.' }))];
      const o = buildOptions(r, turned(piece), wrong, n); const u = 40;
      return { prompt: 'Boşluğu hangi parça tam olarak doldurur? Parçaları döndürmek yok.', scene: { w: C * u + 8, h: R * u + 8, items: [{ k: 'rect', x: 2, y: 2, w: C * u + 4, h: R * u + 4, stroke: 'mor', r: 4, dash: true }, ...rest.map(([i, j]): Item => ({ k: 'rect', x: j * u + 5, y: i * u + 5, w: u - 2, h: u - 2, c: 'gri', r: 4 }))] }, play: { type: 'single', options: o.options }, answer: o.answer, explain: [`Boşlukta ${k} kare var.`, 'Boşluğun köşelerini parçanın köşeleriyle karşılaştır.'], hint: 'Boşluğun en geniş yerinde kaç kare var?' };
    },
  },
  {
    id: 'sp-perspektif', category: cat, name: 'Perspektif algılama', grades: [1, 2, 3], type: 'order',
    make({ r, d }) {
      const k = d < 2 ? 3 : d < 4 ? 4 : 5; const o = r.sample(distinct(r), k); const sizes = [96, 72, 54, 40, 29]; const xs = r.shuffle(Array.from({ length: k }, (_, i) => i));
      const depth = o.map((name, i) => ({ name, i })); const items: Item[] = [{ k: 'line', pts: [[60, 250], [235, 60]], c: 'gri', w: 4 }, { k: 'line', pts: [[420, 250], [245, 60]], c: 'gri', w: 4 }];
      depth.slice().reverse().forEach(({ name, i }) => { const y = 208 - i * (150 / (k - 1)); items.push(obj(name, 60 + xs[i] * (360 / (k - 1)) * (1 - i * 0.12) + i * 22, y, sizes[i])); });
      return { prompt: 'Bize en yakın olandan en uzak olana doğru sırala.', scene: { w: 480, h: 260, items }, play: { type: 'order', items: r.shuffle(o).map((x) => ({ id: x, scene: sc(obj(x)), text: OBJECTS[x].tr })) }, answer: o, explain: ['Bize yakın olan nesneler daha büyük ve daha aşağıda görünür.', 'Uzaklaştıkça küçülür ve ufka yaklaşır.'], hint: 'En büyük görünen hangisi?' };
    },
  },
];
