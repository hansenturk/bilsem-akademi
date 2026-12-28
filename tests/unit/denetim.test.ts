import { describe, expect, it } from 'vitest';
import { fromId, generate, templateOf } from '../../src/engine/index.ts';
import type { Answer, Option, Question } from '../../src/engine/types.ts';
import type { Grade } from '../../src/config/grades.ts';
import { COZUCU, hesap } from '../../denetim/cozucu.ts';
import { playable } from '../../src/components/Player.tsx';
import { denetle, metinSorunu, tara } from '../../denetim/denetle.ts';

/** Cevabı bozar: çözücü bunu fark etmiyorsa hiçbir şeyi denetlemiyor demektir. */
function boz(q: Question): Answer | undefined {
  const p = q.play; switch (p.type) {
    case 'single': return p.options.find((o: Option) => o.id !== q.answer)!.id;
    case 'color': return p.options.find((c) => c !== q.answer)!;
    case 'multi': return p.options.filter((o) => !(q.answer as string[]).includes(o.id)).map((o) => o.id);
    case 'order': return [...(q.answer as string[])].reverse();
    case 'grid': return [String([...p.cells.keys()].find((i) => !(q.answer as string[]).includes(String(i)))!)];
    case 'match': case 'drag': { const a = Object.entries(q.answer as Record<string, string>), son = a.find((x) => x[1] !== a[0][1])!; return Object.fromEntries(a.map(([k, v]) => [k, k === a[0][0] ? son[1] : k === son[0] ? a[0][1] : v])); }
    default: return undefined;
  }
}
describe('soru denetimi', () => {
  it('sabit anahtarla taranan soruların hiçbiri hatalı değil', () => { const { soru, bulgu } = tara('sabit-', 12); expect(soru).toBeGreaterThan(50000); expect(bulgu.slice(0, 5)).toEqual([]); }, 120000);
  it('her çözücü bozulmuş cevabı yakalar', () => {
    for (const id of Object.keys(COZUCU)) { let yakalanan = 0; for (const g of templateOf(id)!.grades) for (const l of [2, 5, 9]) { const q = generate(id, g as Grade, l, 'boz'); expect(COZUCU[id](q), q.id).toBeNull(); const b = boz(q); if (b !== undefined && COZUCU[id]({ ...q, answer: b })) yakalanan++; } expect(yakalanan, id).toBeGreaterThan(id === 'va-kac' ? 0 : 2); }
  });
  it('metin denetimi bilinen hataları tanır', () => {
    for (const x of ['Zeynep adlı çocuğun 6 kalem var.', 'Makine her sayıyı 3 çıkarıyor.', 'Üst sırada şeklin küçülüyor.', '3 + 4 = 8', 'Ali  geldi.', "Ali'nin topu"]) expect(metinSorunu(x), x).toBeTruthy();
    for (const x of ['Zeynep adlı çocuğun 6 kalemi var.', 'Makine her sayıyı 3 ile çarpıyor.', '3 + 4 = 7', 'Nesneleri grupla: hayvanlar, taşıtlar...', '18 ÷ 3 = 6']) expect(metinSorunu(x), x).toBeNull(); expect(hesap('2 + 3 × 4')).toBe(14);
  });
  it('okumada bulunan çift cevaplı sorular bir daha çıkmaz', () => {
    const yasak: Record<string, [RegExp, string][]> = { 've-cumle': [[/Acele et/, 'çünkü'], [/hava güzel olursa/, 'Ama'], [/Tavşan ___/, 'dün'], [/Şu anda kitap/, 'okuyacağım'], [/yolcuya/, 'borcumu']], 'lo-parca': [[/yelkenli/, 'yelken']] };
    for (const [id, y] of Object.entries(yasak)) for (const g of [2, 3]) for (let s = 0; s < 400; s++) { const q = generate(id, g as Grade, 1 + (s % 10), `y${s}`); for (const [p, w] of y) if (p.test(q.prompt)) expect((q.play as { options: Option[] }).options.map((o) => o.text), q.id).not.toContain(w); }
    for (let s = 0; s < 400; s++) { const l = Object.keys(generate('ve-eslestir', 3, 1 + (s % 10), `y${s}`).answer as object); for (const [a, b] of [['gemi', 'olta'], ['yagmur', 'kar'], ['agac', 'kus'], ['okul', 'kalem']]) expect(l.includes(a) && l.includes(b)).toBe(false); const q = generate('lo-sinif', 3, 1 + (s % 10), `y${s}`); expect(Object.keys(q.answer as object)).not.toContain('lamba'); }
  });
  it('yüklenemeyen sorunun yerine oynanabilir bir soru gelir', () => { for (const id of ['yok-boyle~2~3~x', 'e:silinmis', 'nu-dizi~9~3~x', '']) expect(denetle(playable(id)), id).toEqual([]); expect(playable('nu-dizi~3~4~3.a').id).toBe('nu-dizi~3~4~3.a'); });
  it('eski kimlikler çözülebilir kalır', () => { for (const s of ['m1x', '2.m1x', '3.m1x']) expect(denetle(fromId(`nu-dizi~3~4~${s}`))).toEqual([]); });
});
