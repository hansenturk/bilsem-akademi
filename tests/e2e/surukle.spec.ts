import { expect, test } from '@playwright/test';
import { TEMPLATES, fromId, questionId } from '../../src/engine/index.ts';
import { demo, drag, stimulus } from './yardim.ts';
/** Her sıralama ve gruplama türünde bütün kartlar yalnızca sürüklenerek yerleştirilir (dokunma yedeği kullanılmaz). */
for (const tur of ['order', 'drag'] as const) for (const t of TEMPLATES.filter((x) => x.type === tur)) test(`sürükle bırak çalışır: ${t.id}`, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1500 }); await demo(page, 'student', 'Deniz');
  for (const s of ['a', 'b']) {
    const id = questionId(t.id, t.grades[0], 5, `sur-${s}`), q = fromId(id), pl = q.play as { items: { id: string }[] }; await page.goto(`/#/ogrenci/calis?soru=${encodeURIComponent(id)}`); await page.locator(`[data-q="${id}"]`).waitFor(); await stimulus(page, q);
    const left = pl.items.map((i) => i.id); const hedef = tur === 'order' ? (q.answer as string[]).map((x, i) => [x, `yuva:${i}`]) : Object.entries(q.answer as Record<string, string>);
    for (const [x, h] of hedef) { const kart = page.locator('[data-drop="havuz"] > button').nth(left.indexOf(x)); await drag(page, kart, page.locator(`[data-drop="${h}"]`)); left.splice(left.indexOf(x), 1); await expect(page.locator('[data-drop="havuz"] > button')).toHaveCount(left.length); }
    await page.getByRole('button', { name: 'Kontrol et' }).click(); await expect(page.getByRole('button', { name: 'Sonraki soru' })).toBeVisible();
  }
});
