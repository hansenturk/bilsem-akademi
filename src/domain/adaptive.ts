import type { Attempt, Mastery } from '../data/schema.ts';
import { CATEGORIES } from '../config/categories.ts';
import type { Grade } from '../config/grades.ts';
import { coreKey } from '../engine/bank.ts';
import { fromId, questionId, templatesFor } from '../engine/index.ts';
import { Rng } from '../engine/rng.ts';
import { pct, sum } from '../lib/util.ts';

export const WINDOW = 10;
export const newMastery = (student_id: string, skill_id: string): Mastery => ({ id: `${student_id}:${skill_id}`, student_id, skill_id, level: 1, recent: [], attempts: 0, correct: 0, hints: 0, total_ms: 0, suggest_lesson: false, updated_at: '' });

/** Son 10 soru: ≥%85 bir seviye yukarı, <%60 bir seviye aşağı ve konu anlatımı önerisi. İpucuyla çözülen soru yarım puan sayılır.
 *  Süre yalnızca kaydedilir; yavaş çözmek seviyeyi hiçbir zaman düşürmez. */
export function applyAttempt(m: Mastery, a: Pick<Attempt, 'correct' | 'hints' | 'ms' | 'created_at'>): Mastery {
  const score = a.correct ? (a.hints > 0 ? 0.5 : 1) : 0; let recent = [...m.recent, score].slice(-WINDOW), level = m.level, suggest = m.suggest_lesson;
  const rate = sum(recent) / recent.length;
  if (recent.length === WINDOW) {
    if (rate >= 0.85) { if (level < 10) level++; recent = []; suggest = false; }
    else if (rate < 0.6) { if (level > 1) level--; recent = []; suggest = true; }
  } else if (recent.length >= 5 && sum(recent.slice(-5)) <= 1) { if (level > 1) level--; recent = []; suggest = true; } // art arda zorlanan öğrenciyi 10 soru bekletme
  else if (suggest && recent.length >= 3 && rate >= 0.85) suggest = false;
  return { ...m, level, recent, attempts: m.attempts + 1, correct: m.correct + Number(a.correct), hints: m.hints + a.hints, total_ms: m.total_ms + a.ms, suggest_lesson: suggest, updated_at: a.created_at };
}
export interface CatStat { id: string; attempts: number; correct: number; rate: number }
export function categoryStats(attempts: Pick<Attempt, 'category_id' | 'correct'>[]): CatStat[] {
  return CATEGORIES.map((c) => { const xs = attempts.filter((a) => a.category_id === c.id), ok = xs.filter((a) => a.correct).length; return { id: c.id, attempts: xs.length, correct: ok, rate: pct(ok, xs.length) }; });
}
/** En az 5 soru çözülmüş kategoriler üzerinden güçlü / geliştirilecek alanlar */
export function strengths(attempts: Pick<Attempt, 'category_id' | 'correct'>[]) {
  const s = categoryStats(attempts).filter((x) => x.attempts >= 5).sort((a, b) => b.rate - a.rate);
  return { strong: s.filter((x) => x.rate >= 75).slice(0, 3), weak: [...s].reverse().filter((x) => x.rate < 75).slice(0, 3) };
}
/** Bir kategoride sıradaki sorular: az çalışılmış ve zorlanılan becerilere öncelik, seviye beceriye göre */
export function pickQuestions(o: { grade: Grade; category?: string; skill?: string; count: number; mastery: Mastery[]; seed: string; level?: number | null; open?: boolean; /** Verilirse yalnızca bu kategoriler */ allowed?: string[]; /** Son günlerde sık gelen beceriler geri plana düşer */ yorgun?: (skill: string) => number }): string[] {
  const r = new Rng(o.seed), by = new Map(o.mastery.map((m) => [m.skill_id, m])); const pool = templatesFor(o.grade, o.category).filter((t) => !o.allowed || o.allowed.includes(t.category)).filter((t) => (o.skill ? t.id === o.skill : o.open || !t.open)); if (!pool.length) return [];
  const need = (id: string) => { const m = by.get(id); if (!m) return 2; const rate = m.recent.length ? sum(m.recent) / m.recent.length : 0.7; return (rate < 0.6 ? 0 : rate < 0.85 ? 2 : 4) + Math.min(3, m.attempts / 15); }; const sira = (id: string) => need(id) + (o.yorgun?.(id) ?? 0);
  const ranked = r.shuffle(pool).sort((a, b) => sira(a.id) - sira(b.id)); const spread = Math.min(ranked.length, Math.max(3, Math.ceil(o.count * 0.8)));
  return Array.from({ length: o.count }, (_, i) => { const t = ranked[i % spread]; return questionId(t.id, o.grade, o.level ?? by.get(t.id)?.level ?? 1, `${o.seed}-${i}`); });
}
const ozler = new Map<string, string>();
const ozOf = (id: string) => { let k = ozler.get(id); if (k === undefined) { try { k = coreKey(fromId(id)); } catch { k = id; } if (ozler.size > 6000) ozler.clear(); ozler.set(id, k); } return k; };
/** Tekrar denetiminde geriye doğru bakılan soru sayısı: günde 30 soruyla yaklaşık üç hafta */
export const MEMORY = 600;
/** Her sorunun özünü öğrencinin son 600 sorusuyla karşılaştırır, görülmüşse aynı beceri ve seviyede yenisini arar.
 *  Görülmemiş soru bulunamazsa en uzun süre önce görülen gelir; akış hiçbir zaman durmaz. seen: eskiden yeniye soru kimlikleri. */
export function freshen(ids: string[], seen: string[]): string[] {
  const son = new Map<string, number>(); seen.slice(-MEMORY).forEach((id, i) => son.set(ozOf(id), i)); let t = MEMORY;
  return ids.map((id) => {
    let x = id, eski = Infinity; for (let k = 0; k <= 24; k++) { const y = k ? `${id}-${k}` : id, s = son.get(ozOf(y)) ?? -1; if (s < eski) { x = y; eski = s; } if (eski < 0) break; }
    son.set(ozOf(x), t++); return x;
  });
}
/** Sınırsız çalışmanın sıradaki turu: son 40 soruda az gelen becerilere yer açar, görülmüş soruları yenisiyle değiştirir. */
export function nextRound(o: Parameters<typeof pickQuestions>[0], seen: string[]): string[] {
  const sik = new Map<string, number>(); seen.slice(-40).forEach((id) => { const k = id.split('~')[0]; sik.set(k, (sik.get(k) ?? 0) + 1); });
  return freshen(pickQuestions({ yorgun: (k) => Math.min(4, (sik.get(k) ?? 0) * 0.8), ...o }), seen);
}
export interface PlanItem { category: string; count: number; reason: string; lesson: boolean }
/** Günün çalışma programı: aynı gün içinde sabit, performansa göre her gün değişir. */
export function dailyPlan(grade: Grade, attempts: Attempt[], mastery: Mastery[], day: string, allowed: string[] = CATEGORIES.map((c) => c.id)): PlanItem[] {
  const before = attempts.filter((a) => a.created_at.slice(0, 10) < day || a.created_at.length === 0); const st = categoryStats(before).filter((c) => allowed.includes(c.id) && templatesFor(grade, c.id).some((t) => !t.open)); const r = new Rng(`plan:${day}`); const out: PlanItem[] = []; const add = (id: string | undefined, count: number, reason: string, lesson = false) => { if (id && !out.some((x) => x.category === id)) out.push({ category: id, count, reason, lesson }); };
  const tried = st.filter((s) => s.attempts >= 5).sort((a, b) => a.rate - b.rate); const sug = new Set(mastery.filter((m) => m.suggest_lesson).map((m) => m.skill_id)); const hasSug = (c: string) => templatesFor(grade, c).some((t) => sug.has(t.id));
  tried.filter((s) => s.rate < 75).slice(0, 2).forEach((s) => add(s.id, 6, 'Burada biraz daha pratik iyi gelir', hasSug(s.id)));
  r.shuffle(st.filter((s) => s.attempts < 5)).slice(0, 2).forEach((s) => add(s.id, 5, 'Henüz keşfetmediğin bir dünya', s.attempts === 0));
  r.shuffle(tried.filter((s) => s.rate >= 75)).slice(0, 1).forEach((s) => add(s.id, 4, 'Güçlü olduğun alanı taze tut'));
  r.shuffle(st).forEach((s) => { if (out.length < 3) add(s.id, 5, 'Bugünün karışık egzersizi'); }); return out.slice(0, 4);
}
