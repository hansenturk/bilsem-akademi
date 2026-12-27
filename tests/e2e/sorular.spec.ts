import { expect, test } from '@playwright/test';
import { TEMPLATES, fromId, questionId } from '../../src/engine/index.ts';
import { demo, rows, solve, watch, go } from './yardim.ts';
/** Her soru türünden (labirentin iki kipi ayrı) bir örnek, arayüzden gerçekten çözülür. */
const picks = new Map<string, string>(); for (const t of TEMPLATES) { const g = t.grades.includes(2) ? 2 : t.grades[0]; const id = questionId(t.id, g, 3, 'e2e'), q = fromId(id); const k = q.play.type === 'maze' ? `maze-${q.play.maze.mode}` : q.play.type + (q.stimulus ? `-${q.stimulus.kind}` : ''); if (!picks.has(k)) picks.set(k, id); }
for (const [type, id] of picks) test(`soru türü: ${type}`, async ({ page }) => {
  const err = watch(page); await demo(page, 'student', 'Deniz'); await go(page, `/ogrenci/calis?soru=${encodeURIComponent(id)}`); await solve(page, id); await page.getByRole('button', { name: type === 'draw' ? 'Bitirdim' : 'Kontrol et' }).click();
  await expect(page.getByRole('button', { name: 'Sonraki soru' })).toBeVisible(); const a = (await rows<{ question_id: string; correct: boolean; response: unknown }>(page, 'question_attempts')).filter((x) => x.question_id === id); expect(a.length).toBe(1); expect(a[0].correct).toBe(true);
  if (type === 'draw') { expect((await rows(page, 'portfolio_items')).length).toBeGreaterThan(0); } expect(err).toEqual([]);
});
test('yanlış cevapta yapıcı geri bildirim, ipucu ve adım adım çözüm', async ({ page }) => {
  const id = questionId('lo-dizi', 2, 3, 'yanlis'), q = fromId(id); await demo(page, 'student', 'Deniz'); await go(page, `/ogrenci/calis?soru=${encodeURIComponent(id)}`); await page.getByRole('button', { name: 'İpucu' }).click(); await expect(page.getByRole('status').last()).toContainText(q.hint); if (q.play.type !== 'single') throw new Error();
  await page.getByRole('radio').nth(q.play.options.findIndex((o) => o.id !== q.answer)).click(); await page.getByRole('button', { name: 'Kontrol et' }).click(); await expect(page.getByText('Yanlış', { exact: true })).toHaveCount(0); await page.getByRole('button', { name: 'Çözümü göster' }).click(); await expect(page.getByText(q.explain.at(-1)!)).toBeVisible({ timeout: 10000 });
  const a = (await rows<{ question_id: string; correct: boolean; hints: number }>(page, 'question_attempts')).find((x) => x.question_id === id)!; expect(a.correct).toBe(false); expect(a.hints).toBe(2);
});
