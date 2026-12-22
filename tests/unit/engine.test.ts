import { describe, expect, it } from 'vitest';
import { TEMPLATES, evaluate, fromId, generate, isOpen, optionCount, validate } from '../../src/engine/index.ts';
import { bank, contentKey } from '../../src/engine/bank.ts';
import { buildExam, presets, EXAM_TYPES } from '../../src/engine/exam.ts';
import { foldNet, hexominoes, opposite } from '../../src/engine/spatial.ts';
import { solveProgram, reaches } from '../../src/engine/maze.ts';
import { cellsKey, flipCells, rotCells, type Cells } from '../../src/engine/scene.ts';
import { CATEGORIES } from '../../src/config/categories.ts';
import type { Grade } from '../../src/config/grades.ts';
import type { Answer, Cmd, Question } from '../../src/engine/types.ts';
import { unfold } from '../../src/engine/templates/uzamsal.ts';

const GRADES: Grade[] = [1, 2, 3, 4];
function wrongAnswer(q: Question): Answer {
  const p = q.play, a = q.answer;
  switch (p.type) {
    case 'single': return p.options.find((o) => o.id !== a)!.id;
    case 'color': return p.options.find((o) => o !== a)!;
    case 'cups': return String((Number(a) + 1) % p.cups);
    case 'multi': case 'grid': case 'hotspot': return (a as string[]).slice(1);
    case 'order': case 'jigsaw': return [...(a as string[])].reverse() as Answer;
    case 'match': case 'drag': { const e = Object.entries(a as Record<string, string>); const o = e.find((x) => x[1] !== e[0][1])!; return { ...(a as object), [e[0][0]]: o[1] } as Answer; }
    case 'rotate': return p.start;
    case 'maze': return [];
    case 'rhythm': return p.beats.map((_, i) => i * 500).slice(0, -1);
    default: return null;
  }
}
describe('kapsam', () => {
  it('en az 60 şablon, 10 kategori ve benzersiz kimlik', () => { expect(TEMPLATES.length).toBeGreaterThanOrEqual(60); expect(new Set(TEMPLATES.map((t) => t.category)).size).toBe(CATEGORIES.length); expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length); });
  it('her sınıfta her kategoriden en az üç şablon var', () => { for (const g of GRADES) for (const c of CATEGORIES) expect(TEMPLATES.filter((t) => t.category === c.id && t.grades.includes(g)).length, `${g} ${c.id}`).toBeGreaterThanOrEqual(3); });
  it('15 soru türü destekleniyor', () => { expect(new Set(TEMPLATES.map((t) => t.type)).size).toBe(15); });
});
describe.each(TEMPLATES.map((t) => [t.id, t] as const))('şablon %s', (_, t) => {
  it('farklı anahtarlarla geçerli, tekrar üretilebilir ve doğrulanabilir soru üretir', () => {
    for (const g of t.grades) for (const l of [1, 3, 5, 8, 10]) {
      const seen = new Set<string>(); const N = 24;
      for (let s = 0; s < N; s++) {
        const q = generate(t.id, g, l, `test${s}`); seen.add(contentKey(q)); expect(validate(q), q.id).toEqual([]); expect(q.type).toBe(t.type); expect(fromId(q.id).answer).toEqual(q.answer);
        expect(JSON.stringify(q)).not.toMatch(/undefined|NaN|\[object/);
        if (isOpen(q)) continue;
        expect(evaluate(q, q.answer), `${q.id} doğru cevap`).toBe(true); expect(evaluate(q, wrongAnswer(q)), `${q.id} yanlış cevap`).toBe(false); expect(evaluate(q, null)).toBe(false);
        if (q.play.type === 'single') { const n = q.play.options.length; expect(n, q.id).toBeGreaterThanOrEqual(2); expect(n, q.id).toBeLessThanOrEqual(Math.max(3, optionCount(g, l))); }
      }
      expect(seen.size, `${t.id} ${g}/${l} çeşitlilik`).toBeGreaterThanOrEqual(t.id.startsWith('ar-') || t.id === 'mu-ritim' ? 5 : 8);
    }
  });
});
describe('bağımsız matematiksel doğrulama', () => {
  it('tam 11 küp açılımı bulunur', () => expect(hexominoes().valid.length).toBe(11));
  it('düz sıradaki karşı yüzler', () => { const n: Cells = [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1]]; const f = foldNet(n)!; expect(opposite(f[1])).toBe(f[3]); expect(opposite(f[2])).toBe(f[4]); expect(opposite(f[0])).toBe(f[5]); });
  it('katlama: delikler çizgiye göre simetrik', () => { expect(unfold(4, [[0, 0]], 'v')).toEqual([[0, 0], [0, 3]]); expect(unfold(4, [[0, 0]], 'vh')).toHaveLength(4); });
  it('döndürülmüş şekil: yalnızca tek seçenek gerçekten dönme ile elde edilir', () => { for (let s = 0; s < 60; s++) { const q = generate('sp-donmus', 4, 6, `x${s}`); const c = q.scene!.items[0]; if (c.k !== 'cells' || q.play.type !== 'single') throw 0; const rots = [0, 1, 2, 3].map((i) => cellsKey(rotCells(c.cells, i))); const ok = q.play.options.filter((o) => { const it = o.scene!.items[0]; return it.k === 'cells' && rots.includes(cellsKey(it.cells)); }); expect(ok.map((o) => o.id)).toEqual([q.answer]); } });
  it('ayna: yalnızca tek seçenek gerçek yansıma', () => { for (let s = 0; s < 60; s++) { const q = generate('sp-ayna', 4, 6, `x${s}`); const c = q.scene!.items[0]; if (c.k !== 'cells' || q.play.type !== 'single') throw 0; const m = cellsKey(flipCells(c.cells)); expect(q.play.options.filter((o) => { const it = o.scene!.items[0]; return it.k === 'cells' && cellsKey(it.cells) === m; }).map((o) => o.id)).toEqual([q.answer]); } });
  it('blok sayısı yükseklik toplamına eşit', () => { for (let s = 0; s < 40; s++) { const q = generate('sp-blok', 3, 6, `x${s}`); const it = q.scene!.items[0]; if (it.k !== 'iso' || q.play.type !== 'single') throw 0; expect(q.play.options.find((o) => o.id === q.answer)!.text).toBe(String(it.h.flat().reduce((a, b) => a + b, 0))); } });
  it('robot: çözüm en kısa ve hedefe ulaşıyor', () => { for (let s = 0; s < 40; s++) { const q = generate('co-robot', 4, 8, `x${s}`); if (q.play.type !== 'maze') throw 0; const sol = solveProgram(q.play.maze)!; expect(reaches(q.play.maze, sol)).toBe(true); expect(sol.length).toBeLessThanOrEqual(q.play.maze.maxCmds); expect(evaluate(q, [...sol, 'ileri', 'ileri', 'ileri', 'ileri', 'ileri', 'ileri'] as Cmd[])).toBe(false); } });
  it('ritim: tempo farkı kabul, sıra farkı ret', () => { const q = generate('mu-ritim', 2, 5, 'a'); if (q.play.type !== 'rhythm') throw 0; expect(evaluate(q, q.play.beats.map((b) => b * 1.4 + 90))).toBe(true); const b = q.play.beats; const iv = b.slice(1).map((x, i) => x - b[i]); let t = 0; const inv = [0, ...iv.map((x) => (t += x === 400 ? 800 : 400))]; expect(evaluate(q, inv)).toBe(false); });
  it('bozuk girdiler hata atmadan yanlış sayılır', () => { for (const t of TEMPLATES) { const q = generate(t.id, t.grades[0], 5, 'bozuk'); for (const x of [{}, [], '', 0, [1, 2], ['zzz'], { a: 'b' }, NaN] as Answer[]) expect(typeof evaluate(q, x)).toBe('boolean'); } expect(() => fromId('yok~1~1~a')).toThrow(); expect(() => fromId('va-ayni~9~1~a')).toThrow(); });
});
describe('soru bankası ve sınavlar', () => {
  it.each(GRADES)('%i. sınıfta en az 150 benzersiz, doğrulanmış soru', (g) => { const b = bank(g); expect(b.length).toBeGreaterThanOrEqual(150); expect(new Set(b.map(contentKey)).size).toBe(b.length); b.forEach((q) => expect(evaluate(q, q.answer), q.id).toBe(true)); });
  it('en az 20 farklı hazır deneme; hepsi istenen sayıda ve tekrarsız', () => { const all = GRADES.flatMap(presets); expect(all.length).toBeGreaterThanOrEqual(20); const sig = new Set<string>(); for (const p of all) { const count = EXAM_TYPES.find((t) => t.kind === p.kind)!.count; const ids = buildExam({ grade: p.grade, count, seed: p.seed, categories: p.categories }); expect(ids.length, p.id).toBe(count); expect(new Set(ids.map((i) => contentKey(fromId(i)))).size).toBe(count); if (p.categories.length) ids.forEach((i) => expect(p.categories).toContain(fromId(i).category)); sig.add(ids.join()); } expect(sig.size).toBe(all.length); });
});
