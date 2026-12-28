import type { Grade } from '../config/grades.ts';
import type { CategoryId } from '../config/categories.ts';
import { Rng } from './rng.ts';
import type { Answer, Cmd, Ctx, Question, Template } from './types.ts';
import { mod, optionKey, SYM } from './scene.ts';
import { reaches, validPath } from './maze.ts';
import { gorsel } from './templates/gorsel.ts';
import { mantik } from './templates/mantik.ts';
import { uzamsal } from './templates/uzamsal.ts';
import { dikkat } from './templates/dikkat.ts';
import { hafiza } from './templates/hafiza.ts';
import { sayisal } from './templates/sayisal.ts';
import { sozel } from './templates/sozel.ts';
import { kodlama } from './templates/kodlama.ts';
import { muzik } from './templates/muzik.ts';
import { sanat } from './templates/sanat.ts';
import { yeniGorsel } from './templates/yeni-gorsel.ts';
import { yeniMantik } from './templates/yeni-mantik.ts';
import { yeniSozel } from './templates/yeni-sozel.ts';

export const TEMPLATES: Template[] = [...gorsel, ...mantik, ...uzamsal, ...dikkat, ...hafiza, ...sayisal, ...sozel, ...kodlama, ...muzik, ...sanat, ...yeniGorsel, ...yeniMantik, ...yeniSozel];
const MAP = new Map(TEMPLATES.map((t) => [t.id, t]));
export const templateOf = (id: string) => MAP.get(id);
/** Hata bildirimi sonrası yöneticinin durdurduğu şablonlar: yeni soru üretmez, eski kayıtlar okunmaya devam eder. */
export const disabledTemplates = new Set<string>();
export const templatesFor = (grade: Grade, category?: string) => TEMPLATES.filter((t) => !disabledTemplates.has(t.id) && t.grades.includes(grade) && (!category || t.category === category));

export function optionCount(grade: Grade, level: number) {
  if (grade === 1) return level <= 2 ? 2 : level <= 6 ? 3 : 4;
  if (grade === 2) return level <= 4 ? 3 : 4;
  if (grade === 3) return level <= 5 ? 4 : 5;
  return level <= 3 ? 4 : 5;
}
/** "Tek farklı olanı bul" sorularında yanlış seçeneklerin birbirinin aynı olması kuraldır. */
const ODD = new Set(['va-farkli', 'mu-farkli']);

/** İçerik sürümü. 2: genişletilmiş havuzlar, 3: denetimde bulunan hatalar düzeltildi. Kaydedilmiş kimlikler kendi sürümüyle aynı soruyu vermeye devam eder. */
export const CONTENT = '3.';
const surumOf = (seed: string) => (seed.startsWith('3.') ? 3 : seed.startsWith('2.') ? 2 : 1);
/** Soru kimliği üretim bilgisinin tamamını taşır: şablon~sınıf~seviye~anahtar. Yeni kimlikler her zaman güncel içerik sürümüyle kurulur. */
export const questionId = (templateId: string, grade: number, level: number, seed: string) => `${templateId}~${grade}~${level}~${seed.startsWith(CONTENT) ? seed : CONTENT + seed}`;
const cache = new Map<string, Question>();

export const generate = (templateId: string, grade: Grade, level: number, seed: string): Question => produce(questionId(templateId, grade, level, seed), templateId, grade, level, seed.startsWith(CONTENT) ? seed : CONTENT + seed);
function produce(id: string, templateId: string, grade: Grade, level: number, seed: string): Question {
  const hit = cache.get(id); if (hit) return hit;
  const t = MAP.get(templateId); if (!t) throw new Error(`Bilinmeyen şablon: ${templateId}`);
  if (!t.grades.includes(grade)) throw new Error(`${templateId} ${grade}. sınıfta kullanılmıyor`);
  const lv = Math.max(1, Math.min(10, Math.round(level))); let last: unknown;
  for (let a = 0; a < 60; a++) {
    try {
      const c: Ctx = { r: new Rng(`${id}#${a}`, surumOf(seed)), grade, level: lv, d: (grade - 1) * 2 + (lv - 1) * 0.5, n: optionCount(grade, lv) }; const dr = t.make(c);
      const q: Question = { ...dr, id, grade, category: t.category, skill: t.id, type: dr.play.type, level: lv, time: Math.round(dr.time ?? 25 + c.d * 4), xp: 8 + lv * 2, templateId, seed };
      const e = validate(q); if (e.length) throw new Error(e.join('; '));
      if (cache.size > 600) cache.clear(); cache.set(id, q); return q;
    } catch (e) { last = e; }
  }
  throw new Error(`${id}: 60 denemede geçerli soru üretilemedi (${String(last)})`);
}
export function fromId(id: string): Question {
  const [t, g, l, ...s] = id.split('~'); if (!t || !['1', '2', '3', '4'].includes(g) || !(Number(l) >= 1 && Number(l) <= 10) || !s.length) throw new Error('Geçersiz soru kimliği');
  return produce(id, t, Number(g) as Grade, Number(l), s.join('~'));
}
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && new Set(a).size === a.length && a.every((x) => b.includes(x));

/** Yapısal doğrulama: her soru öğrenciye gösterilmeden önce buradan geçer. */
export function validate(q: Pick<Question, 'play' | 'answer' | 'prompt' | 'explain' | 'hint' | 'templateId'>): string[] {
  const e: string[] = []; const p = q.play, need = (ok: boolean, m: string) => { if (!ok) e.push(m); };
  need(!!q.prompt.trim(), 'yönerge boş'); need(q.explain.length > 0, 'açıklama yok');
  const uniq = (xs: { id: string }[]) => new Set(xs.map((x) => x.id)).size === xs.length;
  switch (p.type) {
    case 'single': case 'multi': {
      const ks = p.options.map(optionKey); need(uniq(p.options), 'seçenek kimlikleri tekrar ediyor'); need(p.options.length >= 2, 'seçenek sayısı az');
      if (!ODD.has(q.templateId)) need(new Set(ks).size === ks.length, 'aynı görünen seçenekler var');
      if (p.type === 'single') { const i = p.options.findIndex((o) => o.id === q.answer); need(i >= 0, 'doğru cevap seçeneklerde yok'); need(ks.filter((k) => k === ks[i]).length === 1, 'doğru cevabın ikizi var'); if (ODD.has(q.templateId)) need(p.options.length >= 3, 'farklı olan belirsiz'); }
      else { const a = q.answer as string[]; need(a.length > 0 && a.length < p.options.length && a.every((x) => p.options.some((o) => o.id === x)), 'çoklu cevap geçersiz'); }
      break;
    }
    case 'color': need(new Set(p.options).size === p.options.length && p.options.includes(q.answer as never), 'renk cevabı geçersiz'); break;
    case 'order': need(uniq(p.items) && same(q.answer as string[], p.items.map((i) => i.id)), 'sıralama geçersiz'); need(new Set(p.items.map(optionKey)).size === p.items.length, 'aynı görünen öğeler'); break;
    case 'match': { const a = q.answer as Record<string, string>; need(uniq(p.left) && uniq(p.right) && same(Object.keys(a), p.left.map((x) => x.id)) && same(Object.values(a), p.right.map((x) => x.id)), 'eşleştirme geçersiz'); need(new Set(p.right.map(optionKey)).size === p.right.length, 'aynı görünen eşler'); break; }
    case 'drag': { const a = q.answer as Record<string, string>; need(uniq(p.items) && same(Object.keys(a), p.items.map((x) => x.id)) && Object.values(a).every((b) => p.bins.some((x) => x.id === b)), 'gruplama geçersiz'); need(p.bins.every((b) => Object.values(a).includes(b.id)), 'boş kutu var'); break; }
    case 'rotate': need(p.item.k === 'shape' && SYM[p.item.s] !== 0 && !rotEq(p.item.s, p.start, q.answer as number) && mod((q.answer as number) - p.start, p.step) === 0, 'döndürme geçersiz'); break;
    case 'jigsaw': need(p.start.length === p.rows * p.cols && !p.start.every((x, i) => x === i) && new Set(p.start).size === p.start.length, 'yapboz geçersiz'); break;
    case 'hotspot': need(uniq(p.spots) && (q.answer as string[]).length === p.pick && (q.answer as string[]).every((x) => p.spots.some((s) => s.id === x)), 'nokta seçimi geçersiz'); for (let i = 0; i < p.spots.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(p.spots[i].x - p.spots[j].x, p.spots[i].y - p.spots[j].y) < 20) e.push('çakışan noktalar'); break;
    case 'grid': need(p.cells.length === p.rows * p.cols && (q.answer as string[]).length > 0 && new Set(q.answer as string[]).size === (q.answer as string[]).length && (q.answer as string[]).every((x) => +x >= 0 && +x < p.cells.length && !p.fixed?.includes(+x)), 'ızgara geçersiz'); if (p.pick) need((q.answer as string[]).length === p.pick, 'ızgara sayısı uyuşmuyor'); break;
    case 'cards': need(p.deck.length === p.faces.length * 2 && p.faces.every((_, i) => p.deck.filter((x) => x === i).length === 2), 'kart destesi geçersiz'); break;
    case 'cups': { let s = p.start; p.swaps.forEach(([a, b]) => { s = s === a ? b : s === b ? a : s; }); need(String(s) === q.answer, 'bardak takibi geçersiz'); break; }
    case 'maze': need(evaluate(q, q.answer), 'labirent çözümü geçersiz'); break;
    case 'rhythm': need(p.beats.length >= 3 && p.beats[0] === 0 && p.beats.every((b, i) => !i || b > p.beats[i - 1]), 'ritim geçersiz'); break;
    case 'draw': break;
  }
  return e;
}
const rotEq = (s: keyof typeof SYM, a: number, b: number) => { const o = SYM[s] || 360; const m = mod(a - b, 360 / o); return m < 0.5 || 360 / o - m < 0.5; };

/** Cevabı değerlendirir. Sunucu ve istemci aynı işlevi kullanır; bozuk girdi yanlış sayılır, hata atmaz. */
export function evaluate(q: Pick<Question, 'play' | 'answer'>, res: Answer | undefined): boolean {
  if (res === null || res === undefined) return false; const p = q.play, a = q.answer; const strs = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === 'string');
  switch (p.type) {
    case 'single': case 'color': case 'cups': case 'cards': return res === a;
    case 'multi': case 'grid': case 'hotspot': return strs(res) && same(res, a as string[]);
    case 'order': return strs(res) && res.length === (a as string[]).length && res.every((x, i) => x === (a as string[])[i]);
    case 'match': case 'drag': { if (typeof res !== 'object' || Array.isArray(res)) return false; const x = a as Record<string, string>, y = res as Record<string, string>; return Object.keys(x).every((k) => x[k] === y[k]); }
    case 'rotate': return typeof res === 'number' && p.item.k === 'shape' && rotEq(p.item.s, res, a as number);
    case 'jigsaw': return Array.isArray(res) && res.length === p.rows * p.cols && res.every((x, i) => x === i);
    case 'maze': { if (!strs(res)) return false; if (p.maze.mode === 'path') return validPath(p.maze, res); return res.length <= p.maze.maxCmds && res.every((c) => ['ileri', 'sag', 'sol'].includes(c)) && reaches(p.maze, res as Cmd[]); }
    case 'rhythm': { if (!Array.isArray(res) || res.length !== p.beats.length || !res.every((x) => typeof x === 'number' && Number.isFinite(x))) return false; const t = res as number[]; const span = t.at(-1)! - t[0], ref = p.beats.at(-1)!; if (span <= 0) return false; // Tempo farkı cezalandırılmaz: aralıklar toplam süreye oranlanır
      return t.every((x, i) => Math.abs((x - t[0]) / span - p.beats[i] / ref) < 0.42 * (400 / ref)); }
    case 'draw': return false;
  }
}
export const isOpen = (q: Pick<Question, 'play'>) => q.play.type === 'draw';
let counter = 0;
export const newSeed = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export type { CategoryId, Grade };
