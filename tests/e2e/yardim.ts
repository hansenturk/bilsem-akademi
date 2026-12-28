import { expect, type Locator, type Page } from '@playwright/test';
import { fromId } from '../../src/engine/index.ts';
import type { Question } from '../../src/engine/types.ts';
/** Sayfa hatalarını toplar; test sonunda boş olmalıdır. */
export function watch(p: Page) { const e: string[] = []; p.on('pageerror', (x) => e.push(x.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET/.test(m.text())) e.push(m.text()); }); return e; }
export async function demo(p: Page, role: string, label: string) { await p.goto(`/#/giris?rol=${role}`); await p.getByRole('button', { name: label }).click(); await expect(p.getByRole('heading', { name: 'Giriş yap' })).toHaveCount(0); }
export const rows = <T = Record<string, unknown>>(p: Page, t: string) => p.evaluate((k) => JSON.parse(localStorage.getItem(`ba:v1:${k}`) ?? '[]'), t) as Promise<T[]>;
export const go = (p: Page, path: string) => p.goto(`/#${path}`);
export const overflow = (p: Page) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Uyaran varsa (hafıza/ses) çocuğun yapacağı gibi önce onu başlatır. */
export async function stimulus(p: Page, q: Question) { if (!q.stimulus) return; if (q.stimulus.kind === 'memory') { await p.getByRole('button', { name: 'Göster', exact: true }).click(); await p.waitForTimeout(q.stimulus.ms + 150); } else await p.getByRole('button', { name: 'Dinle', exact: true }).click(); }
const center = async (l: Locator) => { await l.scrollIntoViewIfNeeded(); const b = (await l.boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
export async function drag(p: Page, a: Locator, b: Locator) { /* yapışkan alt çubuk kartı örtmesin; iki konum da son kaydırmadan sonra okunur */ await a.evaluate((e) => e.scrollIntoView({ block: 'center' })); if ((await b.boundingBox())!.y < 70) await b.evaluate((e) => e.scrollIntoView({ block: 'center' })); const orta = async (l: Locator) => { const k = (await l.boundingBox())!; return [k.x + k.width / 2, k.y + k.height / 2] as const; }; const [x, y] = await orta(a), [u, v] = await orta(b); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move((x + u) / 2, (y + v) / 2, { steps: 4 }); await p.mouse.move(u, v, { steps: 4 }); await p.mouse.up(); }
/** Soruyu arayüzden, doğru cevapla çözer (Kontrol et'e basmaz). */
export async function solve(p: Page, id: string) {
  const q = fromId(id), a = q.answer, pl = q.play; await stimulus(p, q); const opts = p.getByRole('radiogroup', { name: 'Seçenekler' }).getByRole('radio');
  switch (pl.type) {
    case 'single': await opts.nth(pl.options.findIndex((o) => o.id === a)).click(); break;
    case 'multi': for (const x of a as string[]) await p.getByRole('group', { name: 'Seçenekler' }).getByRole('checkbox').nth(pl.options.findIndex((o) => o.id === x)).click(); break;
    case 'color': await p.getByRole('radiogroup', { name: 'Renkler' }).getByRole('radio').nth(pl.options.indexOf(a as never)).click(); break;
    case 'order': { const left = pl.items.map((i) => i.id); for (const [i, x] of (a as string[]).entries()) { const t = p.locator('[data-drop="havuz"] > button').nth(left.indexOf(x)); if (i === 0) await drag(p, t, p.locator('[data-drop="yuva:0"]')); else await t.click(); left.splice(left.indexOf(x), 1); } break; }
    case 'match': for (const [l, r] of Object.entries(a as Record<string, string>)) { await p.locator(`[data-drop="${l}"]`).click(); await p.locator(`[data-drop="${r}"]`).click(); } break;
    case 'drag': { const left = pl.items.map((i) => i.id); for (const x of [...left]) { await drag(p, p.locator('[data-drop="havuz"] > button').nth(left.indexOf(x)), p.locator(`[data-drop="${(a as Record<string, string>)[x]}"]`)); left.splice(left.indexOf(x), 1); } break; }
    case 'rotate': for (let i = 0; i < ((((a as number) - pl.start) % 360) + 360) % 360 / pl.step; i++) await p.getByRole('button', { name: 'Sağa döndür' }).click(); break;
    case 'jigsaw': { const v = [...pl.start]; for (let i = 0; i < v.length; i++) if (v[i] !== i) { const j = v.indexOf(i); await p.locator(`[data-drop="${j}"]`).click(); await p.locator(`[data-drop="${i}"]`).click(); [v[i], v[j]] = [v[j], v[i]]; } break; }
    case 'hotspot': for (const x of a as string[]) await p.locator('button.absolute.rounded-full').nth(pl.spots.findIndex((s) => s.id === x)).click(); break;
    case 'grid': for (const x of a as string[]) await p.getByRole('button', { name: new RegExp(`^${Math.floor(+x / pl.cols) + 1}\\. satır ${(+x % pl.cols) + 1}\\. sütun`) }).click(); break;
    case 'cards': for (let f = 0; f < pl.faces.length; f++) { for (const [i, d] of pl.deck.entries()) if (d === f) await p.getByRole('button', { name: `${i + 1}. kart, kapalı` }).click(); await p.waitForTimeout(550); } break;
    case 'cups': await p.getByRole('button', { name: 'Başlat' }).click(); await expect(p.getByRole('button', { name: 'Tekrar izle' })).toBeVisible({ timeout: 20000 }); await p.waitForTimeout(550); await p.getByRole('button', { name: `${Number(a) + 1}. bardak` }).click(); break;
    case 'rhythm': { const d = p.getByRole('button', { name: 'Davula vur' }); const t0 = Date.now(); await d.focus(); for (const b of pl.beats) { const w = b - (Date.now() - t0); if (w > 0) await p.waitForTimeout(w); await p.keyboard.press('Enter'); } break; }
    case 'maze': if (pl.maze.mode === 'program') for (const c of a as string[]) await p.getByRole('group', { name: 'Komutlar' }).getByRole('button').nth(['ileri', 'sol', 'sag'].indexOf(c)).click(); else for (const k of (a as string[]).slice(1)) await p.locator(`[data-k="${k}"]`).click(); break;
    case 'draw': { const [x, y] = await center(p.locator('canvas')); await p.mouse.move(x - 60, y); await p.mouse.down(); await p.mouse.move(x + 60, y + 30, { steps: 6 }); await p.mouse.up(); break; }
  }
}
