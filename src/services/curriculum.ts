import type { Grade } from '../config/grades.ts';
import { templatesFor } from '../engine/index.ts';
import type { Template } from '../engine/types.ts';
export const STAGES = [{ id: 'ogren', name: 'Öğren', icon: 'Lightbulb' }, { id: 'ornek', name: 'Örnek çöz', icon: 'Puzzle' }, { id: 'pratik', name: 'Pratik yap', icon: 'Target' }, { id: 'test', name: 'Kendini test et', icon: 'ClipboardCheck' }] as const;
export const CHAPTERS = 3;
export const TOTAL_STOPS = CHAPTERS * STAGES.length;
/** Kategorideki becerileri üç bölüme paylaştırır. Durak no = bölüm × 4 + aşama. */
export function chapterSkills(grade: Grade, category: string, ch: number): Template[] { const t = templatesFor(grade, category); const per = Math.ceil(t.length / CHAPTERS); const x = t.slice(ch * per, (ch + 1) * per); return x.length ? x : t.slice(-Math.min(2, t.length)); }
export const parseStop = (n: number) => ({ chapter: Math.floor(n / STAGES.length), stage: STAGES[n % STAGES.length] });
