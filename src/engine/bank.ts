import type { Grade } from '../config/grades.ts';
import { TEMPLATES, fromId, questionId, templatesFor } from './index.ts';
import type { Question } from './types.ts';

/** Başlangıç soru bankası: her şablon, uygun olduğu her sınıfta dört zorlukta sabit anahtarla üretilir. */
export const BANK_LEVELS = [2, 4, 6, 9];
export const contentKey = (q: Question) => JSON.stringify([q.prompt, q.scene, q.stimulus, q.play]);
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
