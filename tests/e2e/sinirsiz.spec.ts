import { expect, test, type Page } from '@playwright/test';
import { demo, go, overflow, rows, solve, watch } from './yardim.ts';
/** Yeni açılmış, demo verisi olmayan hesap: kullanıcının gerçekte yaşadığı yol. */
async function yeniUye(p: Page) {
  await go(p, '/kayit'); await p.locator('#ad').fill('Yeni Veli'); await p.locator('#eposta').fill('yeni@veli.tr'); await p.locator('#yenisifre').fill('uzun-sifre-1'); await p.getByRole('checkbox').check(); await p.getByRole('button', { name: 'Hesap aç' }).click();
  await p.getByRole('button', { name: 'Çocuk hesabı aç' }).click(); await p.locator('#ogr-ad').fill('Mavi'); await p.locator('#ogr-kadi').fill('mavi'); await p.locator('#ogr-pin').fill('2468'); await p.getByRole('dialog').getByRole('checkbox').check(); await p.getByRole('dialog').getByRole('button', { name: 'Hesabı aç' }).click();
  await p.getByRole('button', { name: 'Şimdi çalışmaya başla' }).click(); await expect(p.getByText('Merhaba Mavi')).toBeVisible();
}
const coz = async (p: Page) => { await solve(p, (await p.locator('[data-q]').getAttribute('data-q'))!); await p.getByRole('button', { name: 'Kontrol et' }).click(); };
test('yeni üye 5 sorudan sonra da, 20 sorudan sonra da kesintisiz devam eder', async ({ page }) => {
  test.setTimeout(50_000); const err = watch(page); await yeniUye(page); await page.getByRole('link', { name: 'Başla', exact: true }).first().click(); await expect(page.getByText('Soru 1', { exact: true })).toBeVisible(); await go(page, '/ogrenci/calis?kat=mantik&n=5'); // günlük program tarihe göre değişir, uzun koşu sabit dünyada
  const seen = new Set<string>(); for (let i = 0; i < 26; i++) { await expect(page.getByText(`Soru ${i + 1}`, { exact: true })).toBeVisible(); const id = (await page.locator('[data-q]').getAttribute('data-q'))!; expect(seen.has(id)).toBe(false); seen.add(id); await coz(page); if (i < 25) await page.getByRole('button', { name: 'Sonraki soru' }).click(); }
  await page.getByRole('button', { name: 'Bitir', exact: true }).click(); await expect(page.getByText('26 sorudan')).toBeVisible(); expect((await rows<{ question_id: string }>(page, 'question_attempts')).filter((a) => seen.has(a.question_id)).length).toBe(26); await page.getByRole('button', { name: 'Çalışmaya devam et' }).click(); await expect(page.locator('[data-q]')).toBeVisible();
  await go(page, '/ogrenci'); await expect(page.getByRole('link', { name: 'Sınırsız soru çöz' })).toBeVisible(); expect(err).toEqual([]);
});
test('yeni üyeye bütün dünyalar, duraklar, oyunlar ve denemeler açık', async ({ page }) => {
  await yeniUye(page); await go(page, '/ogrenci/moduller'); await expect(page.locator('main ol a')).toHaveCount(10); await expect(page.locator('main')).not.toContainText(/Premium|sonra açılır|kilitli/);
  await go(page, '/ogrenci/moduller/sanat'); await expect(page.locator('main ol a')).toHaveCount(12); await go(page, '/ogrenci/moduller/kodlama/durak/10'); await expect(page.locator('[data-q]')).toBeVisible();
  await go(page, '/ogrenci/oyunlar'); await expect(page.locator('main')).not.toContainText('Premium'); await go(page, '/ogrenci/oyunlar/tangram'); await expect(page.locator('[data-tangram]')).toBeVisible();
  await go(page, '/ogrenci/denemeler'); await expect(page.getByRole('button', { name: /soru, \d+ dk/ })).toHaveCount(29); await expect(page.locator('main button:disabled')).toHaveCount(0); await expect(page.locator('main')).not.toContainText('Premium');
});
test('üye olmadan da sınırsız çözülür', async ({ page }) => { await go(page, '/ornek/2'); for (let i = 0; i < 12; i++) { await coz(page); await page.getByRole('button', { name: 'Sonraki soru' }).click(); } await expect(page.getByText('Soru 13', { exact: true })).toBeVisible(); });
test('hiçbir sayfada ücret ya da üyelik planı geçmez', async ({ page }) => {
  for (const x of ['/', '/kayit', '/gizlilik']) { await go(page, x); await expect(page.locator('body')).not.toContainText(/Premium|Kurumsal|Üyelik seçenekleri/); }
  await demo(page, 'parent', 'Veli'); await go(page, '/veli/hesap'); await expect(page.locator('main')).not.toContainText(/Premium|Üyelik/); await page.getByRole('button', { name: 'Çıkış' }).click(); await demo(page, 'admin', 'Yönetici'); await expect(page.locator('body')).not.toContainText(/Üyelik/);
});
test('telefonda çalışma ekranının düğmeleri taşmaz', async ({ page }) => { await page.setViewportSize({ width: 360, height: 740 }); await demo(page, 'student', 'Deniz'); await go(page, '/ogrenci/calis?kat=mantik'); await coz(page); await expect(page.getByRole('button', { name: 'Bitir', exact: true })).toBeInViewport(); await expect(page.getByRole('button', { name: 'Sonraki soru' })).toBeInViewport(); expect(await overflow(page)).toBeLessThanOrEqual(0); });
test('yeni deneme her seferinde başka sorularla kurulur', async ({ page }) => {
  const err = watch(page); await demo(page, 'student', 'Deniz'); const kur = async () => { await go(page, '/ogrenci'); await go(page, '/ogrenci/denemeler'); await page.getByRole('button', { name: /^Yeni mini deneme/ }).click(); await page.getByRole('button', { name: 'Sınavı başlat' }).click(); await expect(page.getByRole('timer')).toBeVisible(); const ids = (await rows<{ question_ids: string[] }>(page, 'exam_attempts')).at(-1)!.question_ids; await page.getByRole('button', { name: 'Bitir', exact: true }).click(); await page.getByRole('button', { name: 'Bitir ve sonucu gör' }).click(); return ids; };
  const a = await kur(), b = await kur(); expect(a).toHaveLength(10); expect(b).toHaveLength(10); expect(a.filter((x) => b.includes(x))).toEqual([]); expect(err).toEqual([]);
});
test('uzun kelimeler kutudan taşmaz', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await demo(page, 'student', 'Deniz');
  for (const id of ['ve-alfabe~4~8~2.goz', 've-harf~4~8~2.goz', 've-hece~3~8~2.goz', 'at-kod~4~8~2.goz', 've-alfabe~2~2~2.goz']) { await go(page, `/ogrenci/calis?soru=${encodeURIComponent(id)}`); await expect(page.locator(`[data-q="${id}"]`)).toBeVisible(); const tasan = await page.locator('[data-q] button').evaluateAll((bs) => bs.filter((b) => [...b.querySelectorAll('span')].some((x) => x.scrollWidth > x.clientWidth + 1 && x.clientWidth > 0)).map((b) => b.textContent)); expect(tasan, id).toEqual([]); expect(await overflow(page)).toBeLessThanOrEqual(0); }
});
