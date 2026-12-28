import { CATEGORIES } from '../config/categories.ts';
import type { Attempt, AttemptCtx, ExamAnswer, ExamAttempt, Session, Stroke } from '../data/schema.ts';
import { disk, store } from '../data/store.ts';
import { applyAttempt, newMastery } from '../domain/adaptive.ts';
import { BADGES, starsFor, tasksFor, type Stats } from '../domain/rewards.ts';
import { evaluate, fromId, isOpen } from '../engine/index.ts';
import type { Answer, Question } from '../engine/types.ts';
import { dayKey, nowIso, uid } from '../lib/util.ts';

const by = <T extends { student_id: string }>(xs: T[], id: string) => xs.filter((x) => x.student_id === id);
export const statsOf = (id: string): Stats => ({ attempts: by(store.all('question_attempts'), id), sessions: by(store.all('practice_sessions'), id), exams: by(store.all('exam_attempts'), id), tasks: by(store.all('daily_tasks'), id), earned: by(store.all('student_achievements'), id) });
export const masteryOf = (id: string) => by(store.all('skill_mastery'), id);
export const xpFor = (q: Pick<Question, 'xp'>, correct: boolean, hints: number, open = false) => (open ? q.xp : correct ? Math.max(4, q.xp - hints * 4) : 1);

export function recordAttempt(o: { studentId: string; q: Question; response: Answer; hints: number; ms: number; context: AttemptCtx; sessionId?: string | null; at?: string }): Attempt {
  const open = isOpen(o.q); const correct = open ? true : evaluate(o.q, o.response);
  const a: Attempt = { id: uid(), student_id: o.studentId, question_id: o.q.id, skill_id: o.q.skill, category_id: o.q.category, grade: o.q.grade, level: o.q.level, context: o.context, session_id: o.sessionId ?? null, response: open ? null : o.response, correct, hints: o.hints, ms: Math.min(o.ms, 600000), xp: xpFor(o.q, correct, o.hints, open), created_at: o.at ?? nowIso() };
  store.put('question_attempts', a);
  if (!open) store.put('skill_mastery', applyAttempt(store.get('skill_mastery', `${o.studentId}:${o.q.skill}`) ?? newMastery(o.studentId, o.q.skill), a));
  return a;
}
/* ---- Üye olmadan çözülenler: yalnızca bu cihazda, kimliksiz bekler; öğrenci isterse kendi hesabına ekler ---- */
export interface GuestAttempt { q: string; response: Answer; hints: number; ms: number; at: string }
const GUEST = '_misafir';
export const guestAttempts = (): GuestAttempt[] => { try { return JSON.parse(disk.get(GUEST) ?? '[]'); } catch { return []; } };
export const clearGuest = () => disk.del(GUEST);
export function recordGuest(q: Question, response: Answer, hints: number, ms: number) { disk.set(GUEST, JSON.stringify([...guestAttempts(), { q: q.id, response, hints, ms: Math.min(ms, 600000), at: nowIso() }].slice(-300))); }
/** Bekleyen çözümleri öğrencinin hesabına işler; 10 soruluk çalışmalar olarak kaydeder. */
export function claimGuest(studentId: string): number {
  const xs = guestAttempts(); clearGuest(); let n = 0;
  for (let i = 0; i < xs.length; i += 10) { const sid = uid(), done: Attempt[] = []; for (const x of xs.slice(i, i + 10)) { try { done.push(recordAttempt({ studentId, q: fromId(x.q), response: x.response, hints: x.hints, ms: x.ms, context: 'practice', sessionId: sid, at: x.at })); } catch { /* artık üretilemeyen soru */ } } if (!done.length) continue; n += done.length; finishSession({ id: sid, student_id: studentId, kind: 'practice', category_id: null, game_id: null, assignment_id: null, total: done.length, correct: done.filter((a) => a.correct).length, ms: done.reduce((t, a) => t + a.ms, 0) }, done.at(-1)!.created_at); }
  return n;
}
export function finishSession(s: Omit<Session, 'id' | 'stars' | 'finished_at'> & { id?: string; stars?: number }, at = nowIso()): Session {
  const row: Session = { ...s, id: s.id ?? uid(), stars: s.stars ?? starsFor(s.correct, s.total), finished_at: at }; store.put('practice_sessions', row); settle(s.student_id); return row;
}
/** Kazanılan rozetleri ve tamamlanan görevleri işler; yeni rozetleri döndürür. */
export function settle(studentId: string) {
  const s = statsOf(studentId), allowed = openCategories(); const has = new Set(s.earned.map((e) => e.achievement_id)); const fresh = BADGES.filter((b) => !has.has(b.id) && b.value(s) >= b.goal);
  if (fresh.length) store.put('student_achievements', ...fresh.map((b) => ({ id: `${studentId}:${b.id}`, student_id: studentId, achievement_id: b.id, earned_at: nowIso() })));
  const done = tasksFor(s, new Date(), allowed).filter((t) => t.value >= t.goal && !s.tasks.some((x) => x.task_key === t.key && x.day === t.day)); if (done.length) store.put('daily_tasks', ...done.map((t) => ({ id: `${studentId}:${t.day}:${t.key}`, student_id: studentId, day: t.day, task_key: t.key, xp: t.xp, done_at: nowIso() })));
  return fresh;
}
/** Duraklar istenen sırayla çözülebilir. stage: baştan itibaren aralıksız tamamlanan durak sayısı; atlanan durağın yıldızı 0 kalır. */
export function setStage(studentId: string, category: string, stage: number, stars: number) {
  const id = `${studentId}:${category}`, cur = store.get('module_progress', id); const st = [...(cur?.stars ?? [])]; for (let i = 0; i < stage; i++) st[i] ??= 0; st[stage] = Math.max(st[stage] ?? 0, stars, 1); let next = cur?.stage ?? 0; while (st[next] > 0) next++; store.put('module_progress', { id, student_id: studentId, category_id: category, stage: next, stars: st, updated_at: nowIso() });
}
export function savePortfolio(studentId: string, q: Question, drawing: Stroke[]) { store.put('portfolio_items', { id: uid(), student_id: studentId, question_id: q.id, prompt: q.prompt, drawing, note: null, created_at: nowIso() }); }
export const inactiveCategories = () => new Set(store.all('categories').filter((c) => !c.active).map((c) => c.id));
/** Bütün dünyalar herkese açıktır; yalnızca yöneticinin kapattığı kategoriler gizlenir. */
export function openCategories() { const off = inactiveCategories(); return CATEGORIES.filter((c) => !off.has(c.id)).map((c) => c.id as string); }

/* ---- Deneme sınavı ---- */
export function startExam(o: { studentId: string; title: string; kind: string; examId: string | null; questionIds: string[]; minutes: number; timed: boolean }): ExamAttempt {
  const t = Date.now(); const a: ExamAttempt = { id: uid(), exam_id: o.examId, student_id: o.studentId, title: o.title, kind: o.kind, question_ids: o.questionIds, status: 'suruyor', timed: o.timed, started_at: new Date(t).toISOString(), ends_at: o.timed ? new Date(t + o.minutes * 60000).toISOString() : null, finished_at: null, ms: 0 }; store.put('exam_attempts', a); return a;
}
export const answersOf = (attemptId: string) => store.find('exam_answers', (x) => x.attempt_id === attemptId).sort((a, b) => a.position - b.position);
export function saveAnswer(att: ExamAttempt, position: number, q: Question, response: Answer, addMs: number) {
  if (att.status !== 'suruyor') return; const id = `${att.id}:${position}`, cur = store.get('exam_answers', id); const res = response === undefined ? cur?.response ?? null : response; store.put('exam_answers', { id, attempt_id: att.id, student_id: att.student_id, question_id: q.id, position, response: res, correct: res === null ? false : evaluate(q, res), ms: (cur?.ms ?? 0) + addMs });
}
export function finishExam(attemptId: string, q: (id: string) => Question) {
  const a = store.get('exam_attempts', attemptId); if (!a || a.status === 'bitti') return; const end = Math.min(Date.now(), a.ends_at ? Date.parse(a.ends_at) : Infinity); store.put('exam_attempts', { ...a, status: 'bitti', finished_at: new Date(end).toISOString(), ms: end - Date.parse(a.started_at) });
  // Sınav cevapları da beceri seviyesine katılır; boş bırakılanlar katılmaz.
  for (const x of answersOf(attemptId)) if (x.response !== null) recordAttempt({ studentId: a.student_id, q: q(x.question_id), response: x.response, hints: 0, ms: x.ms, context: 'exam', sessionId: a.id });
  settle(a.student_id);
}
export interface ExamResult { total: number; correct: number; wrong: number; blank: number; rate: number; ms: number; avgMs: number; cats: { id: string; total: number; correct: number; rate: number }[]; best: string | null; weak: string | null; delta: number | null }
export function examResult(a: ExamAttempt, answers: ExamAnswer[], catOf: (qid: string) => string, prev?: number): ExamResult {
  const m = new Map(answers.map((x) => [x.position, x])); const total = a.question_ids.length, correct = answers.filter((x) => x.correct).length, blank = a.question_ids.filter((_, i) => (m.get(i)?.response ?? null) === null).length; const g = new Map<string, { total: number; correct: number }>(); a.question_ids.forEach((q, i) => { const c = catOf(q), x = g.get(c) ?? { total: 0, correct: 0 }; x.total++; if (m.get(i)?.correct) x.correct++; g.set(c, x); });
  const cats = [...g].map(([id, x]) => ({ id, ...x, rate: Math.round((x.correct / x.total) * 100) })); const s = [...cats].sort((x, y) => y.rate - x.rate); const rate = Math.round((correct / total) * 100); const answered = total - blank;
  return { total, correct, wrong: total - correct - blank, blank, rate, ms: a.ms, avgMs: answered ? Math.round(answers.reduce((x, y) => x + y.ms, 0) / answered) : 0, cats, best: s.length > 1 && s[0].rate > s.at(-1)!.rate ? s[0].id : null, weak: s.length > 1 && s[0].rate > s.at(-1)!.rate ? s.at(-1)!.id : null, delta: prev === undefined ? null : rate - prev };
}
