import { CATEGORIES } from '../config/categories.ts';
import type { Grade } from '../config/grades.ts';
import { contentKey } from './bank.ts';
import { fromId, questionId, templatesFor } from './index.ts';
import { Rng } from './rng.ts';

export interface ExamSpec { grade: Grade; count: number; seed: string; categories?: string[]; level?: number; /** Adaptif: beceriye göre seviye */ levelOf?: (skill: string) => number; /** Kategori ağırlığı (varsayılan 1) */ weight?: (cat: string) => number }

/** Kategorilere dengeli dağıtılmış, içeriği tekrarsız soru kimlikleri üretir. */
export function buildExam(s: ExamSpec): string[] {
  const r = new Rng(`sinav:${s.seed}:${s.grade}`); const cats = CATEGORIES.map((c) => c.id as string).filter((c) => !s.categories?.length || s.categories.includes(c));
  const pools = new Map(cats.map((c) => [c, r.shuffle(templatesFor(s.grade, c).filter((t) => !t.open && !t.noExam))])); const live = cats.filter((c) => pools.get(c)!.length);
  if (!live.length) throw new Error('Bu seçimle sınav oluşturulamıyor.');
  const used = new Map<string, number>(live.map((c) => [c, 0])), seen = new Set<string>(), out: { id: string; c: string; l: number }[] = [];
  for (let i = 0; out.length < s.count && i < s.count * 8; i++) {
    const c = [...live].sort((a, b) => used.get(a)! / (s.weight?.(a) ?? 1) - used.get(b)! / (s.weight?.(b) ?? 1))[0]; const k = used.get(c)!; const p = pools.get(c)!, t = p[k % p.length];
    const base = s.levelOf?.(t.id) ?? s.level ?? Math.min(9, 2 + Math.floor((out.length / s.count) * 7)); const id = questionId(t.id, s.grade, Math.max(1, Math.min(10, base)), `${s.seed}-${i}`); const key = contentKey(fromId(id));
    used.set(c, k + 1); if (seen.has(key)) continue; seen.add(key); out.push({ id, c, l: base });
  }
  return out.sort((a, b) => live.indexOf(a.c) - live.indexOf(b.c) || a.l - b.l).map((x) => x.id);
}
export type ExamKind = 'mini' | 'kisa' | 'standart' | 'uzun' | 'kategori' | 'adaptif' | 'ogretmen';
export interface ExamType { kind: ExamKind; name: string; count: number; minutes: number }
/** Yönetici panelinden değiştirilebilir. Resmî sınav formatı değildir. */
export const EXAM_TYPES: ExamType[] = [
  { kind: 'mini', name: 'Mini deneme', count: 10, minutes: 12 }, { kind: 'kisa', name: 'Kısa deneme', count: 20, minutes: 25 }, { kind: 'standart', name: 'Standart deneme', count: 40, minutes: 50 }, { kind: 'uzun', name: 'Uzun deneme', count: 60, minutes: 75 }, { kind: 'kategori', name: 'Kategori denemesi', count: 12, minutes: 15 }, { kind: 'adaptif', name: 'Sana özel deneme', count: 20, minutes: 30 },
];
export interface Preset { id: string; title: string; kind: ExamKind; grade: Grade; categories: string[]; seed: string }
export function presets(grade: Grade): Preset[] {
  const mk = (kind: ExamKind, title: string, seed: string, categories: string[] = []): Preset => ({ id: `hazir-${grade}-${seed}`, title, kind, grade, categories, seed });
  const seri = (kind: ExamKind, ad: string, kod: string, n: number) => Array.from({ length: n }, (_, i) => mk(kind, `${ad} ${i + 1}`, `${kod}${i + 1}`));
  return [...seri('mini', 'Mini deneme', 'mini', 4), ...seri('kisa', 'Kısa deneme', 'kisa', 4), ...seri('standart', 'Standart deneme', 'std', 4), ...seri('uzun', 'Uzun deneme', 'uzun', 4),
    ...CATEGORIES.filter((c) => c.id !== 'sanat').map((c) => mk('kategori', c.name, `kat-${c.id}`, [c.id]))];
}
