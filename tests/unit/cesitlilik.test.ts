import { describe, expect, it } from 'vitest';
import { applyAttempt, newMastery, nextRound } from '../../src/domain/adaptive.ts';
import { coreKey } from '../../src/engine/bank.ts';
import { TEMPLATES, fromId, generate } from '../../src/engine/index.ts';
import { BILMECE, CAKISAN, DEYIM, GROUPS2, KELIME, NEDEN2, PARCA2, SESTES, STORY2 } from '../../src/engine/icerik.ts';
import { OBJECTS } from '../../src/engine/objects.ts';
import { hece } from '../../src/engine/templates/yeni-sozel.ts';
import type { Grade } from '../../src/config/grades.ts';
import type { Mastery } from '../../src/data/schema.ts';

/** Her gün 30 soru çözen, %80 başarılı bir öğrencinin günleri */
function calis(grade: Grade, toplam: number, category?: string) {
  const m = new Map<string, Mastery>(); const ids: string[] = [];
  while (ids.length < toplam) for (const id of nextRound({ grade, category, count: 10, mastery: [...m.values()], seed: `g${grade}${category ?? ''}${ids.length}` }, ids)) { const k = id.split('~')[0]; m.set(k, applyAttempt(m.get(k) ?? newMastery('x', k), { correct: ids.length % 5 !== 0, hints: 0, ms: 1000, created_at: '' })); ids.push(id); }
  return ids;
}
const tekrar = (ids: string[]) => { const k = ids.map((id) => coreKey(fromId(id))); return 1 - new Set(k).size / k.length; };

describe('uzun süreli çeşitlilik', () => {
  it.each([1, 2, 3, 4] as Grade[])('%i. sınıf: karışık çalışmada 1500 sorunun çok azı daha önce görülmüş olabilir', (g) => { const ids = calis(g, 1500); expect(tekrar(ids)).toBeLessThan(0.03); expect(new Set(ids.map((i) => i.split('~')[0])).size).toBe(TEMPLATES.filter((t) => t.grades.includes(g) && !t.open).length); }, 60_000);
  it('aynı soru 60 soruluk bir çalışmada iki kez gelmez', () => { for (const g of [1, 2, 3, 4] as Grade[]) for (const c of ['sozel', 'muzik', 'sayisal']) { const ids = calis(g, 60, c); expect(tekrar(ids), `${g} ${c}`).toBe(0); } });
  it('art arda turlarda beceriler döner', () => { const ids = calis(2, 100); expect(new Set(ids.map((i) => i.split('~')[0])).size).toBeGreaterThan(45); });
});
describe('elle yazılmış içerik', () => {
  const tek = (xs: string[], ad: string) => expect(new Set(xs).size, ad).toBe(xs.length);
  it('cevaplar tekrarsız, nesneler gerçek', () => {
    tek(BILMECE.map((b) => b[0]), 'bilmece'); tek(DEYIM.map((b) => b[0]), 'deyim'); tek(DEYIM.map((b) => b[1]), 'deyim anlamı'); tek(SESTES.map((b) => b[0]), 'sesteş'); tek(KELIME, 'kelime');
    for (const [a, b, c, w] of STORY2) [a, b, c, ...w].forEach((x) => expect(OBJECTS, x).toHaveProperty(x)); for (const [a, b] of NEDEN2) [a, b].forEach((x) => expect(OBJECTS, x).toHaveProperty(x)); for (const [a] of PARCA2) expect(OBJECTS, a).toHaveProperty(a);
  });
  it('bir kelime iki kavram grubunda birden yer almaz', () => { tek(Object.values(GROUPS2).flat(), 'gruplar'); CAKISAN.flat().forEach((g) => expect(GROUPS2, g).toHaveProperty(g)); });
  it('hece sayımı', () => { expect(['kuş', 'kedi', 'araba', 'kaplumbağa', 'saat'].map(hece)).toEqual([1, 2, 3, 4, 2]); });
  it('en dar beceride bile her seviyede en az 16 farklı soru vardır', () => { for (const t of TEMPLATES) for (const l of [1, 5, 9]) { const s = new Set<string>(); for (let i = 0; i < 120; i++) s.add(coreKey(generate(t.id, t.grades[0], l, `k${i}`))); expect(s.size, `${t.id} ${l}`).toBeGreaterThanOrEqual(16); } }, 60_000);
});
