import { describe, expect, it } from 'vitest';
import { CAP, TANGRAM, TANGRAM_TARGETS, area, balanceSet, blockPuzzle, countSudoku, coverage, inside, solvable, sudoku, tubes, wallMaze } from '../../src/games/logic.ts';
describe('oyun kuralları', () => {
  it('sudoku tek çözümlü ve çözümü kurallı', () => { for (const n of [4, 6] as const) for (let s = 0; s < 15; s++) { const { sol, puz } = sudoku(n, n === 4 ? 8 : 18, `s${s}`); expect(countSudoku(puz, n, 3)).toBe(1); expect(countSudoku(sol.map((r, i) => r.map((v, j) => (i || j ? v : null))), n, 3)).toBe(1); sol.forEach((r) => expect(new Set(r).size).toBe(n)); } });
  it('labirentte bütün kareler birbirine bağlı', () => { const n = 9, g = wallMaze(n, 'a'); const seen = new Set(['0,0']), q = [[0, 0]]; while (q.length) { const [a, b] = q.pop()!; [[-1, 0, 1], [0, 1, 2], [1, 0, 4], [0, -1, 8]].forEach(([x, y, m]) => { const k = `${a + x},${b + y}`; if (g[a][b] & m && !seen.has(k)) { seen.add(k); q.push([a + x, b + y]); } }); } expect(seen.size).toBe(n * n); });
  it('renk tüpleri çözülebilir ve dengeli', () => { for (let c = 3; c <= 6; c++) { const t = tubes(c, 'x'); expect(solvable(t)).toBe(true); for (let k = 0; k < c; k++) expect(t.flat().filter((x) => x === k).length).toBe(CAP); } });
  it('blok parçaları tahtayı tam doldurur', () => { for (let s = 0; s < 20; s++) { const p = blockPuzzle(5, 5, `b${s}`); const all = p.flatMap((x) => x.cells.map(([a, b]) => `${a + x.at[0]},${b + x.at[1]}`)); expect(all.length).toBe(25); expect(new Set(all).size).toBe(25); } });
  it('ağırlıklar iki eşit gruba ayrılabilir', () => { for (let s = 0; s < 20; s++) { const w = balanceSet(6, 9, `w${s}`); expect(w.reduce((a, b) => a + b) % 2).toBe(0); } });
  it('tangram hedefleri aynı yedi parçadan, çakışmadan kurulur', () => { const base = TANGRAM.map((t) => area(t.p)); expect(base.reduce((a, b) => a + b)).toBeCloseTo(16); for (const t of TANGRAM_TARGETS) { t.polys.forEach((p, i) => expect(area(p), `${t.id} ${i}`).toBeCloseTo(base[i])); // birleşim alanı = 16 → çakışma yok
      let n = 0; const st = 0.05; const xs = t.polys.flat().map((p) => p[0]), ys = t.polys.flat().map((p) => p[1]); for (let x = Math.min(...xs) + 0.013; x < Math.max(...xs); x += st) for (let y = Math.min(...ys) + 0.017; y < Math.max(...ys); y += st) if (t.polys.some((p) => inside(p, [x, y]))) n++; expect(n * st * st, t.id).toBeGreaterThan(15.7); expect(coverage(t.polys, t.polys)).toBe(1); } });
});
import { rhythmCheck } from '../../src/games/rhythm.ts';
import { GAMES } from '../../src/games/catalog.ts';
import { templateOf } from '../../src/engine/index.ts';
describe('ritim ve oyun listesi', () => {
  it('ritimde tempo farkı kabul edilir, aralık karışıklığı edilmez', () => { expect(rhythmCheck([400, 800], [0, 500, 1500], 0.5)).toBe(true); expect(rhythmCheck([400, 800], [0, 800, 1200], 0.5)).toBe(false); expect(rhythmCheck([400, 800], [0, 400], 0.5)).toBe(false); });
  it('19 oyun var ve motor tabanlı olanların her sınıfta sorusu var', () => { expect(GAMES.length).toBe(19); for (const g of GAMES) if (g.skills) for (const gr of [1, 2, 3, 4] as const) expect(g.skills.some((k) => templateOf(k)?.grades.includes(gr)), `${g.id} ${gr}`).toBe(true); });
});
