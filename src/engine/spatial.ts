import type { Cells } from './scene.ts';
import { cellsKey, normCells } from './scene.ts';

/** Altı kareli bir açılımı katlar. Dönen dizi: her kare için yüz numarası (0-5) ya da küp olmuyorsa null.
 *  Zar yuvarlama yöntemi: komşu kareye geçmek küpü o yöne yuvarlamakla aynıdır. */
export function foldNet(cells: Cells): number[] | null {
  type Die = [number, number, number, number, number, number]; // alt, üst, kuzey, güney, doğu, batı
  const roll: Record<string, (d: Die) => Die> = {
    '0,1': ([b, t, n, s, e, w]) => [e, w, n, s, t, b], '0,-1': ([b, t, n, s, e, w]) => [w, e, n, s, b, t],
    '1,0': ([b, t, n, s, e, w]) => [s, n, b, t, e, w], '-1,0': ([b, t, n, s, e, w]) => [n, s, t, b, e, w],
  };
  const idx = new Map(cells.map((c, i) => [c.join(), i])); const face: number[] = Array(cells.length).fill(-1);
  const q: [number, Die][] = [[0, [0, 1, 2, 3, 4, 5]]]; face[0] = 0;
  while (q.length) {
    const [i, d] = q.shift()!;
    for (const [k, f] of Object.entries(roll)) {
      const [dr, dc] = k.split(',').map(Number); const j = idx.get([cells[i][0] + dr, cells[i][1] + dc].join());
      if (j !== undefined && face[j] < 0) { const nd = f(d); face[j] = nd[0]; q.push([j, nd]); }
    }
  }
  return new Set(face).size === 6 && !face.includes(-1) ? face : null;
}
export const opposite = (f: number) => f ^ 1;

/** Bütün altı kareli bitişik şekiller (dönme/yansıma dahil tekil) */
let cache: { valid: Cells[]; invalid: Cells[] } | null = null;
export function hexominoes() {
  if (cache) return cache;
  let set = new Map<string, Cells>([[cellsKey([[0, 0]]), [[0, 0]]]]);
  for (let n = 1; n < 6; n++) {
    const next = new Map<string, Cells>();
    for (const c of set.values()) for (const [r, k] of c) for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      if (c.some((x) => x[0] === r + dr && x[1] === k + dc)) continue;
      const m = normCells([...c, [r + dr, k + dc]]); next.set(cellsKey(m), m);
    }
    set = next;
  }
  const canon = (c: Cells) => { let best = ''; let x = c; for (let f = 0; f < 2; f++) { for (let t = 0; t < 4; t++) { x = normCells(x.map(([r, k]) => [k, -r])); const s = cellsKey(x); if (!best || s < best) best = s; } x = normCells(x.map(([r, k]) => [r, -k])); } return best; };
  const uniq = new Map<string, Cells>(); for (const c of set.values()) uniq.set(canon(c), c);
  const all = [...uniq.values()].filter((c) => Math.max(...c.flat()) <= 4);
  return (cache = { valid: all.filter((c) => foldNet(c)), invalid: all.filter((c) => !foldNet(c)) });
}
export const views = (h: number[][]) => ({
  /** Önden: her sütunun en yükseği */
  front: h[0].map((_, c) => Math.max(...h.map((r) => r[c]))),
  /** Sağdan: sağ taraftan bakan için önden arkaya */
  right: [...h].reverse().map((r) => Math.max(...r)),
  top: h.map((r) => r.map((v) => (v > 0 ? 1 : 0))),
});
