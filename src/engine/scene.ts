import { OBJECTS } from './objects.ts';
import type { ColorName, Fill, Item, Option, Scene, ShapeName, SolidName } from './types.ts';
import { Reject } from './types.ts';
import type { Rng } from './rng.ts';

/** Dönme simetrisi: 0 = her açıda aynı, n = 360/n derecede bir aynı görünür */
export const SYM: Record<ShapeName, number> = { daire: 0, kare: 4, ucgen: 3, yildiz: 5, kalp: 1, altigen: 6, besgen: 5, eskenar: 2, arti: 4, ay: 1, ok: 1, damla: 1, yarimdaire: 1, yamuk: 1, bayrak: 1, simsek: 2 };
const CHIRAL = new Set<ShapeName>(['bayrak', 'simsek']);
export const SHAPES = Object.keys(SYM) as ShapeName[];
export const SHAPE_TR: Record<ShapeName, string> = { daire: 'daire', kare: 'kare', ucgen: 'üçgen', yildiz: 'yıldız', kalp: 'kalp', altigen: 'altıgen', besgen: 'beşgen', eskenar: 'eşkenar dörtgen', arti: 'artı', ay: 'ay', ok: 'ok', damla: 'damla', yarimdaire: 'yarım daire', yamuk: 'yamuk', bayrak: 'bayrak', simsek: 'şimşek' };
export const COLOR_TR: Record<ColorName, string> = { kirmizi: 'kırmızı', mavi: 'mavi', sari: 'sarı', yesil: 'yeşil', mor: 'mor', turuncu: 'turuncu', pembe: 'pembe', turkuaz: 'turkuaz', gri: 'gri', siyah: 'siyah', beyaz: 'beyaz', lacivert: 'lacivert' };
export const SOLID_TR: Record<SolidName, string> = { kup: 'küp', kure: 'küre', silindir: 'silindir', koni: 'koni', piramit: 'piramit', prizma: 'dikdörtgenler prizması' };
export const FILL_TR: Record<Fill, string> = { solid: 'dolu', outline: 'içi boş', stripe: 'çizgili', dots: 'noktalı' };
/** Karıştırılması zor, temel renkler */
export const COLORS: ColorName[] = ['kirmizi', 'mavi', 'sari', 'yesil', 'mor', 'turuncu'];
export const FILLS: Fill[] = ['solid', 'outline', 'stripe', 'dots'];

export const mod = (a: number, n: number) => ((a % n) + n) % n;
export const cap = (s: string) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

export const shape = (s: ShapeName, c: ColorName, x = 50, y = 50, size = 70, extra: Partial<Extract<Item, { k: 'shape' }>> = {}): Item => ({ k: 'shape', s, c, x, y, size, ...extra });
export const obj = (o: string, x = 50, y = 50, size = 76, extra: Partial<Extract<Item, { k: 'obj' }>> = {}): Item => ({ k: 'obj', o, x, y, size, ...extra });
export const text = (t: string | number, x: number, y: number, size = 32, c?: ColorName): Item => ({ k: 'text', t: String(t), x, y, size, c });
export const sc = (items: Item[] | Item, w = 100, h = 100): Scene => ({ w, h, items: Array.isArray(items) ? items : [items] });

const normItem = (i: Item): unknown[] => {
  const n = (v: number) => Math.round(v * 10) / 10;
  switch (i.k) {
    case 'shape': {
      const o = SYM[i.s];
      let rot = o === 0 ? 0 : mod(i.rot ?? 0, 360 / o);
      let flip = !!i.flip;
      if (flip && !CHIRAL.has(i.s)) { flip = false; }
      if (Math.abs(rot - (o ? 360 / o : 360)) < 0.01) rot = 0;
      return ['s', i.s, i.c, n(i.x), n(i.y), n(i.size), n(rot), i.fill ?? 'solid', flip];
    }
    case 'obj': return ['o', i.o, n(i.x), n(i.y), n(i.size), mod(i.rot ?? 0, 360), !!i.sil, i.c ?? '', !!i.flip];
    case 'cells': return ['c', i.c, n(i.x), n(i.y), n(i.u), cellsKey(i.cells)];
    case 'robot': return ['r', n(i.x), n(i.y), mod(i.dir, 4)];
    default: return [JSON.stringify(i)];
  }
};
/** Görsel olarak aynı iki sahne aynı anahtarı üretir (dönme simetrisi dahil). */
export const sceneKey = (s?: Scene) => (s ? JSON.stringify(s.items.map(normItem).map((x) => JSON.stringify(x)).sort()) : '');
export const optionKey = (o: Option) => `${sceneKey(o.scene)}|${o.text ?? ''}|${o.color ?? ''}|${JSON.stringify(o.audio ?? '')}`;

/* ---- Çokkareli (poliomino) yardımcıları ---- */
export type Cells = [number, number][];
export const normCells = (c: Cells): Cells => {
  const r0 = Math.min(...c.map((x) => x[0])), c0 = Math.min(...c.map((x) => x[1]));
  return c.map(([r, k]) => [r - r0, k - c0] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
export const cellsKey = (c: Cells) => JSON.stringify(normCells(c));
export const rotCells = (c: Cells, times = 1): Cells => {
  let x = c;
  for (let i = 0; i < mod(times, 4); i++) x = x.map(([r, k]) => [k, -r] as [number, number]);
  return normCells(x);
};
export const flipCells = (c: Cells): Cells => normCells(c.map(([r, k]) => [r, -k]));
export const allRots = (c: Cells) => [0, 1, 2, 3].map((t) => cellsKey(rotCells(c, t)));
export const isChiral = (c: Cells) => !allRots(c).includes(cellsKey(flipCells(c)));
export function randomPoly(r: Rng, n: number): Cells {
  const c: Cells = [[0, 0]];
  while (c.length < n) {
    const [a, b] = r.pick(c); const [dr, dc] = r.pick([[0, 1], [1, 0], [0, -1], [-1, 0]]);
    if (!c.some((x) => x[0] === a + dr && x[1] === b + dc)) c.push([a + dr, b + dc]);
  }
  return normCells(c);
}
export const cellsScene = (c: Cells, color: ColorName): Scene => {
  const n = normCells(c); const m = Math.max(...n.flat()) + 1;
  return sc({ k: 'cells', cells: n, x: 50, y: 50, u: Math.min(24, 88 / m), c: color });
};

/** Doğru seçenek + olası hatalardan türeyen çeldiriciler. Görsel ikizleri eler; yeterli çeldirici yoksa soruyu reddeder. */
export function buildOptions(r: Rng, correct: Omit<Option, 'id'>, wrong: Omit<Option, 'id'>[], n: number): { options: Option[]; answer: string } {
  const seen = new Set([optionKey({ id: '', ...correct })]);
  const picks: Omit<Option, 'id'>[] = [];
  for (const w of wrong) {
    const k = optionKey({ id: '', ...w });
    if (!seen.has(k)) { seen.add(k); picks.push(w); }
    if (picks.length === n - 1) break;
  }
  if (picks.length < n - 1) throw new Reject('Yeterli çeldirici yok');
  const mixed = r.shuffle([correct, ...picks]);
  const options = mixed.map((o, i) => ({ id: 'abcdef'[i], ...o }));
  return { options, answer: options[mixed.indexOf(correct)].id };
}

/** Ekran okuyucu metni */
export function describeItem(i: Item): string {
  switch (i.k) {
    case 'shape': { const r = SYM[i.s] ? mod(i.rot ?? 0, 360 / SYM[i.s]) : 0; return `${i.fill && i.fill !== 'solid' ? FILL_TR[i.fill] + ' ' : ''}${COLOR_TR[i.c]} ${SHAPE_TR[i.s]}${r ? `, ${Math.round(r)} derece dönük` : ''}`; }
    case 'obj': return OBJECTS[i.o].tr + (i.sil ? ' gölgesi' : '');
    case 'text': return i.t;
    case 'cells': return `${COLOR_TR[i.c]} ${i.cells.length} kareli şekil: ${normCells(i.cells).map(([r, c]) => `${r + 1}. satır ${c + 1}. sütun`).join(', ')}`;
    case 'iso': return `küp yapı, sütun yükseklikleri ${i.h.map((r) => r.join(' ')).join(' / ')}`;
    case 'solid': return SOLID_TR[i.s];
    case 'robot': return `robot, ${['yukarı', 'sağa', 'aşağı', 'sola'][mod(i.dir, 4)]} bakıyor`;
    default: return '';
  }
}
export const describe = (s?: Scene) => (s ? s.items.map(describeItem).filter(Boolean).join('; ') : '');
