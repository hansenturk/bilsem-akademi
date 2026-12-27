import type { Grade } from '../config/grades.ts';
import { TEMPLATES, fromId, questionId, templatesFor } from './index.ts';
import type { Option, Question } from './types.ts';

/** Başlangıç soru bankası: her şablon, uygun olduğu her sınıfta dört zorlukta sabit anahtarla üretilir. */
export const BANK_LEVELS = [2, 4, 6, 9];
export const contentKey = (q: Question) => JSON.stringify([q.prompt, q.scene, q.stimulus, q.play]);
const icerik = (o: Option) => JSON.stringify([o.scene, o.text, o.audio, o.color]);
/** Sorunun özü: seçeneklerin sırası ya da çeldiriciler değişse de aynı kalır. Tekrarı "aynı bilmece, başka seçenekler" düzeyinde yakalar. */
export function coreKey(q: Question): string {
  const p = q.play; const oz = p.type === 'single' ? icerik(p.options.find((o) => o.id === q.answer)!) : p.type === 'multi' ? p.options.filter((o) => (q.answer as string[]).includes(o.id)).map(icerik).sort() : p.type === 'order' || p.type === 'drag' ? p.items.map(icerik).sort() : p.type === 'match' ? p.left.map(icerik).sort() : p.type === 'color' ? q.answer : p;
  return JSON.stringify([q.templateId, q.prompt, q.scene, q.stimulus, oz]);
}
export function bankIds(grade: Grade): string[] {
  return templatesFor(grade).filter((t) => !t.open).flatMap((t) => BANK_LEVELS.map((l) => questionId(t.id, grade, l, `banka-${l}`)));
}
let memo: Partial<Record<Grade, Question[]>> = {};
/** İçeriği aynı çıkan sorular bankaya bir kez girer. */
export function bank(grade: Grade): Question[] {
  if (memo[grade]) return memo[grade]!;
  const seen = new Set<string>(), out: Question[] = [];
  for (const id of bankIds(grade)) { let q = fromId(id); for (let i = 2; seen.has(contentKey(q)) && i < 6; i++) q = fromId(id + i); const k = contentKey(q); if (!seen.has(k)) { seen.add(k); out.push(q); } }
  memo = { ...memo, [grade]: out }; return out;
}
export const templateCount = TEMPLATES.length;
