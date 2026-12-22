import type { Item, Scene } from './types.ts';
import { text } from './scene.ts';

/** Bir sahneyi başka bir sahnenin içine ölçekleyerek yerleştirir. */
export function place(s: Scene, x: number, y: number, k = 1): Item[] {
  return s.items.map((i): Item => {
    switch (i.k) {
      case 'rect': return { ...i, x: x + i.x * k, y: y + i.y * k, w: i.w * k, h: i.h * k, r: (i.r ?? 0) * k };
      case 'line': return { ...i, pts: i.pts.map(([a, b]) => [x + a * k, y + b * k] as [number, number]), w: i.w * k };
      case 'cells': case 'iso': return { ...i, x: x + i.x * k, y: y + i.y * k, u: i.u * k };
      default: return { ...i, x: x + i.x * k, y: y + i.y * k, size: i.size * k };
    }
  });
}
const box = (x: number, y: number, q: boolean, s = 100): Item => ({ k: 'rect', x: x + 2, y: y + 2, w: s - 4, h: s - 4, c: q ? undefined : 'beyaz', stroke: q ? 'mor' : 'gri', r: 16, dash: q });

/** Yan yana kutular; null = soru işareti */
export function strip(cells: (Scene | null)[]): Scene {
  const items: Item[] = [];
  cells.forEach((c, i) => {
    const x = i * 108;
    items.push(box(x, 0, !c));
    items.push(...(c ? place(c, x, 0) : [text('?', x + 50, 50, 46, 'mor')]));
  });
  return { w: cells.length * 108 - 8, h: 100, items };
}
export function matrix(rows: (Scene | null)[][]): Scene {
  const items: Item[] = [];
  rows.forEach((r, i) => r.forEach((c, j) => {
    const x = j * 108, y = i * 108;
    items.push(box(x, y, !c));
    items.push(...(c ? place(c, x, y) : [text('?', x + 50, y + 50, 46, 'mor')]));
  }));
  return { w: rows[0].length * 108 - 8, h: rows.length * 108 - 8, items };
}
/** Çakışmayan rastgele konumlar (ızgaraya bağlı, hafif kaydırılmış) */
export function scatter(r: import('./rng.ts').Rng, n: number, w: number, h: number, cell: number, jitter = 0.18) {
  const cols = Math.floor(w / cell), rows = Math.floor(h / cell);
  if (cols * rows < n) throw new Error('scatter: alan yetersiz');
  const spots = Array.from({ length: cols * rows }, (_, i) => i);
  const cw = w / cols, ch = h / rows;
  return r.sample(spots, n).map((i) => ({
    x: Math.round(((i % cols) + 0.5) * cw + (r.next() - 0.5) * 2 * jitter * cell),
    y: Math.round((Math.floor(i / cols) + 0.5) * ch + (r.next() - 0.5) * 2 * jitter * cell),
  }));
}
