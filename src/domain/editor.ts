import type { Grade } from '../config/grades.ts';
import { validate } from '../engine/index.ts';
import type { ColorName, Fill, Item, Option, Play, Question, Scene, ShapeName } from '../engine/types.ts';
/** Kod bilmeden soru hazırlamak için düzenleyici taslağı. Kaydedilirken oyuncunun kullandığı Question biçimine çevrilir. */
export interface EdOption { id: string; mode: 'sekil' | 'nesne' | 'yazi'; s: ShapeName; o: string; c: ColorName; fill: Fill; rot: number; text: string; why: string }
export interface EdDraft { prompt: string; hint: string; explain: string; grade: Grade; category: string; skill: string; level: number; kind: 'single' | 'multi'; items: Item[]; options: EdOption[]; answer: string[] }
export const CANVAS = { w: 360, h: 140 };
export const newOption = (id: string, s: ShapeName = 'daire'): EdOption => ({ id, mode: 'sekil', s, o: 'elma', c: 'mavi', fill: 'solid', rot: 0, text: '', why: '' });
export const emptyDraft = (grade: Grade = 2): EdDraft => ({ prompt: '', hint: '', explain: '', grade, category: 'mantik', skill: 'lo-dizi', level: 3, kind: 'single', items: [], options: [newOption('a', 'kare'), newOption('b', 'daire'), newOption('c', 'ucgen')], answer: [] });
const optScene = (o: EdOption): Scene => ({ w: 100, h: 100, items: [o.mode === 'sekil' ? { k: 'shape', s: o.s, x: 50, y: 50, size: 70, c: o.c, fill: o.fill, rot: o.rot } : { k: 'obj', o: o.o, x: 50, y: 50, size: 76, rot: o.rot }] });
export function toQuestion(d: EdDraft, id: string): Question {
  const options: Option[] = d.options.map((o) => ({ id: o.id, ...(o.mode === 'yazi' ? { text: o.text.trim() } : { scene: optScene(o) }), ...(o.why.trim() ? { why: o.why.trim() } : {}) })); const play: Play = { type: d.kind, options };
  return { id, grade: d.grade, category: d.category as Question['category'], skill: d.skill, type: d.kind, level: d.level, time: 60, xp: 8 + d.level * 2, templateId: 'editor', seed: '', prompt: d.prompt.trim(), hint: d.hint.trim(), explain: d.explain.split('\n').map((x) => x.trim()).filter(Boolean), play, answer: d.kind === 'single' ? d.answer[0] ?? null : d.answer, ...(d.items.length ? { scene: { ...CANVAS, items: d.items } } : {}) };
}
/** Yayın öncesi denetim: motorun kuralları + düzenleyiciye özgü eksikler */
export function checkDraft(d: EdDraft): string[] {
  const e: string[] = []; if (d.prompt.trim().length < 5) e.push('Yönerge yaz.'); if (!d.hint.trim()) e.push('Bir ipucu yaz.'); if (!d.explain.trim()) e.push('Çözüm açıklaması yaz.'); if (d.options.length < 2) e.push('En az iki seçenek ekle.'); if (d.options.some((o) => o.mode === 'yazi' && !o.text.trim())) e.push('Boş yazı seçeneği var.'); if (!d.answer.length) e.push('Doğru cevabı işaretle.'); if (d.kind === 'multi' && d.answer.length === d.options.length) e.push('Çoklu seçimde en az bir yanlış seçenek kalmalı.');
  if (!e.length) for (const m of validate(toQuestion(d, 'e:denetim'))) e.push(({ 'aynı görünen seçenekler var': 'Aynı görünen iki seçenek var. Birini değiştir.', 'doğru cevabın ikizi var': 'Doğru cevapla aynı görünen başka bir seçenek var.' } as Record<string, string>)[m] ?? `Denetim: ${m}`); return [...new Set(e)];
}
