import { expect, test, type Page } from '@playwright/test';
import { demo, go, rows, solve, watch } from './yardim.ts';
type A = { student_id: string; session_id: string }; type S = { student_id: string; total: number; stars: number };
const coz = async (p: Page, n: number) => { for (let i = 0; i < n; i++) { await solve(p, (await p.locator('[data-q]').getAttribute('data-q'))!); await p.getByRole('button', { name: /^(Kontrol et|Bitirdim)$/ }).click(); if (i < n - 1) await p.getByRole('button', { name: 'Sonraki soru' }).click(); } };
async function veli(p: Page) { await go(p, '/kayit'); await p.locator('#ad').fill('Yeni Veli'); await p.locator('#eposta').fill('yeni@veli.tr'); await p.locator('#yenisifre').fill('uzun-sifre-1'); await p.getByRole('checkbox').check(); await p.getByRole('button', { name: 'Hesap aç' }).click(); await expect(p).toHaveURL(/veli/); }
async function cocuk(p: Page) { await p.getByRole('button', { name: 'Çocuk hesabı aç' }).click(); await p.locator('#ogr-ad').fill('Mavi'); await p.locator('#ogr-kadi').fill('mavi'); await p.locator('#ogr-pin').fill('2468'); const d = p.getByRole('dialog'); await d.getByRole('checkbox').check(); await d.getByRole('button', { name: 'Hesabı aç' }).click(); }
const benim = async <T extends { student_id: string }>(p: Page, t: string) => (await rows<T>(p, t)).filter((x) => !x.student_id.startsWith('d-'));

test('üye olmadan çözülenler hesaba eklenir, öğrenci ve veli istatistikte görür', async ({ page }) => {
  const err = watch(page); await go(page, '/ornek/2'); await coz(page, 3); await veli(page); await cocuk(page); await page.getByRole('button', { name: 'Şimdi çalışmaya başla' }).click();
  await expect(page.getByText('Bu cihazda üye olmadan 3 soru çözülmüş.')).toBeVisible(); await page.getByRole('button', { name: 'Benim, hesabıma ekle' }).click(); await expect(page.getByText('Bu cihazda üye olmadan')).toHaveCount(0); expect((await benim<A>(page, 'question_attempts')).length).toBe(3);
  await page.getByRole('link', { name: 'Bütün istatistiklerimi göster' }).click(); await expect(page.locator('main')).toContainText('3çözülen soru'); await page.reload(); await expect(page.locator('main')).toContainText('3çözülen soru');
  await go(page, '/giris?rol=parent'); await page.locator('#kimlik').fill('yeni@veli.tr'); await page.locator('#sifre').fill('uzun-sifre-1'); await page.getByRole('button', { name: 'Giriş yap' }).click(); await expect(page.locator('main')).toContainText('3soru'); await expect(page.locator('main')).toContainText('İlk Adım'); expect(err).toEqual([]);
});
test('giriş yapmış öğrenci sınıf kartından çalışınca kayıt tutulur; yarıda kapanan çalışma da sayılır', async ({ page }) => {
  await veli(page); await cocuk(page); await page.getByRole('button', { name: 'Şimdi çalışmaya başla' }).click(); await expect(page.getByText('Merhaba Mavi')).toBeVisible();
  await go(page, '/'); await go(page, '/ornek/2'); await expect(page).toHaveURL(/ogrenci\/calis/); await coz(page, 2); await page.reload(); await go(page, '/ogrenci');
  await expect(page.getByLabel('Özet')).toContainText('2çözülen soru'); await expect(page.getByLabel('Özet')).toContainText('%100'); const s = await benim<S>(page, 'practice_sessions'); expect(s).toHaveLength(1); expect(s[0]).toMatchObject({ total: 2, stars: 3 });
});
test('yanlış denenip bırakılan soru da kaydedilir', async ({ page }) => {
  await demo(page, 'student', 'Deniz'); await go(page, '/ogrenci/calis?beceri=nu-dizi'); await expect(page.locator('[data-q]')).toBeVisible(); const n = (await rows(page, 'question_attempts')).length; const o = page.getByRole('radio'); const bitti = page.getByRole('button', { name: 'Çözümü göster' });
  for (let i = 0; i < 2 && !(await bitti.isVisible()); i++) { await o.nth(i).click(); await page.getByRole('button', { name: 'Kontrol et' }).click(); if (await page.getByRole('button', { name: 'Sonraki soru' }).isVisible()) { await page.getByRole('button', { name: 'Sonraki soru' }).click(); i = -1; } }
  const once = (await rows(page, 'question_attempts')).length; await page.getByRole('button', { name: 'Çıkış', exact: true }).click(); await page.getByRole('button', { name: 'Bitir ve sonucu gör' }).or(page.getByRole('dialog').getByRole('button', { name: 'Çık' })).click(); await expect.poll(async () => (await rows(page, 'question_attempts')).length).toBe(once + 1); expect(once).toBeGreaterThanOrEqual(n);
});
test('veli sınıf kartına dokununca çocuğun hesabına yönlendirilir', async ({ page }) => {
  await demo(page, 'parent', 'Demo veli'); await go(page, '/ornek/2'); await page.getByRole('link', { name: 'Deniz olarak çalış' }).click(); await expect(page.locator('#kimlik')).toHaveValue('deniz'); await page.locator('#sifre').fill('1234'); await page.getByRole('button', { name: 'Giriş yap', exact: true }).click(); await expect(page.getByText('Merhaba Deniz')).toBeVisible();
});
test('kayıt saklanamıyorsa kullanıcı uyarılır, oturum boyunca veri kaybolmaz', async ({ page }) => {
  await demo(page, 'student', 'Deniz'); await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('dolu', 'QuotaExceededError'); }; }); await go(page, '/ogrenci/calis?kat=mantik'); await coz(page, 1); await page.getByRole('button', { name: 'Bitir', exact: true }).click(); await go(page, '/ogrenci'); await expect(page.getByText('Bu tarayıcı kayıtları saklayamıyor')).toBeVisible();
});
