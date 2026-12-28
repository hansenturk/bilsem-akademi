import { TEMPLATES, evaluate, fromId, questionId, validate } from '../src/engine/index.ts';
import { sceneKey } from '../src/engine/scene.ts';
import type { Item, Option, Question, Scene } from '../src/engine/types.ts';
import { COZUCU, hesap } from './cozucu.ts';

export interface Bulgu { id: string; sorun: string }
const ODD = new Set(['va-farkli', 'mu-farkli']);
const kucuk = (s: string) => s.toLocaleLowerCase('tr').trim();
const sinir = (i: Item): [number, number, number, number] | null => i.k === 'rect' ? [i.x, i.y, i.x + i.w, i.y + i.h] : i.k === 'line' ? [Math.min(...i.pts.map((p) => p[0])), Math.min(...i.pts.map((p) => p[1])), Math.max(...i.pts.map((p) => p[0])), Math.max(...i.pts.map((p) => p[1]))] : i.k === 'shape' || i.k === 'obj' ? [i.x - i.size / 2, i.y - i.size / 2, i.x + i.size / 2, i.y + i.size / 2] : null;

/** Türkçe yazım ve işlem denetimi: her metne uygulanır. */
export function metinSorunu(t: string): string | null {
  if (/undefined|NaN|null|\$\{|\[object/.test(t)) return 'boş değer yazıya karışmış'; if (/ {2}| [.,?!](?!\.)|,,|\?\.|(?<!\.)\.\.(?!\.)/.test(t)) return 'noktalama ya da boşluk hatası'; if (/\p{L}'\p{L}|\d'\p{L}/u.test(t)) return 'düz kesme işareti';
  if (/ adlı çocuğun \d+ (bilye|kalem|çıkartma|kurabiye|balon) var/.test(t)) return 'iyelik eki eksik'; if (/her sayıyı \d+ (ekliyor|çıkarıyor)/.test(t)) return 'yanlış hâl eki'; if (/şeklin [^.]*(dönüyor|küçülüyor)/.test(t)) return 'özne-yüklem uyuşmazlığı';
  for (const m of t.matchAll(/(?<![\d.,/=] ?)(\d+(?: [+−×÷] \d+)+) = (\d+)(?! [+−×÷])/g)) if (hesap(m[1]) !== Number(m[2])) return `işlem yanlış: ${m[0]}`;
  return null;
}
/** Bir soruyu baştan sona denetler; sorun yoksa boş liste döner. */
export function denetle(q: Question): string[] {
  const e: string[] = [...validate(q)], p = q.play; const O: Option[] = p.type === 'single' || p.type === 'multi' ? p.options : p.type === 'order' || p.type === 'drag' ? p.items : p.type === 'match' ? [...p.left, ...p.right] : [];
  for (const t of [q.prompt, q.hint, ...q.explain, ...O.flatMap((o) => [o.text ?? '', o.why ?? '']), ...(p.type === 'drag' ? p.bins.map((b) => b.label) : [])]) { const s = metinSorunu(t); if (s) e.push(`${s}: "${t}"`); }
  if (!/[.?!)]$/.test(q.prompt)) e.push('yönerge noktalamasız bitiyor');
  const S: (Scene | undefined)[] = [q.scene, q.stimulus?.kind === 'memory' ? q.stimulus.scene : undefined, ...O.map((o) => o.scene)]; for (const s of S) for (const i of s?.items ?? []) { const b = sinir(i); if (b && (b[0] < -12 || b[1] < -12 || b[2] > s!.w + 12 || b[3] > s!.h + 12)) { e.push('çizim alanın dışına taşıyor'); break; } }
  if (!ODD.has(q.templateId)) for (const L of p.type === 'match' ? [p.left, p.right] : [O]) { const k = L.map((o) => `${sceneKey(o.scene)}|${kucuk(o.text ?? '')}|${JSON.stringify(o.audio ?? '')}|${o.color ?? ''}`); if (new Set(k).size < k.length) e.push('aynı görünen seçenekler'); }
  if (p.type === 'single') { const a = p.options.find((o) => o.id === q.answer); if (a?.why) e.push('doğru cevaba hata açıklaması yazılmış'); if (a?.text && !a.scene && a.text.length > 3 && kucuk(q.hint).split(/[^\p{L}\d.]+/u).includes(kucuk(a.text))) e.push('ipucu cevabı söylüyor'); for (const o of p.options) if (o.id !== q.answer && evaluate(q, o.id)) e.push('yanlış seçenek kabul ediliyor'); if (p.options.some((o) => /^[-−]\d/.test(o.text ?? ''))) e.push('eksi sayı seçeneği'); }
  if (p.type !== 'draw' && !evaluate(q, p.type === 'cards' ? 'tamam' : q.answer)) e.push('kayıtlı cevap kabul edilmiyor');
  const coz = COZUCU[q.templateId]; if (coz) { try { const s = coz(q); if (s) e.push(s); } catch (x) { e.push(`çözücü okuyamadı: ${x instanceof Error ? x.message : x}`); } }
  return e;
}
/** anahtar: her çalıştırmada değişirse her seferinde yeni sorular taranır. */
export function tara(anahtar: string, adet: number, parca = 0, bolu = 1): { soru: number; bulgu: Bulgu[] } {
  const bulgu: Bulgu[] = []; let soru = 0; for (const t of TEMPLATES.filter((_, i) => i % bolu === parca)) for (const g of t.grades) for (let l = 1; l <= 10; l++) for (let s = 0; s < adet; s++) { const id = questionId(t.id, g, l, `${anahtar}${s}`); soru++; try { for (const x of denetle(fromId(id))) bulgu.push({ id, sorun: x }); } catch (x) { bulgu.push({ id, sorun: `üretilemedi: ${x instanceof Error ? x.message : x}` }); } }
  return { soru, bulgu };
}
