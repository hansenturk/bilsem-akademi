import { z } from 'zod';
import type { Attempt, Mastery, User } from '../src/data/schema.ts';
import { applyAttempt, newMastery } from '../src/domain/adaptive.ts';
import { BADGES, starsFor, type Stats } from '../src/domain/rewards.ts';
import { FREE_DAILY_QUESTIONS } from '../src/config/plans.ts';
import { evaluate, fromId, isOpen, templateOf } from '../src/engine/index.ts';
import { checkDraft, type EdDraft } from '../src/domain/editor.ts';
import type { Answer, Question } from '../src/engine/types.ts';
import type { Q, Row } from './db.ts';
const id = z.string().min(1).max(120), t = z.iso.datetime(), n = z.number().int().nonnegative(), any = z.unknown();
/** Yazılabilen tablolar ve kabul edilen alanlar. Listede olmayan tablo ve sütun yok sayılmaz, reddedilir ya da ayıklanır. */
const S = {
  users: z.object({ id, display_name: z.string().min(1).max(80), email: z.string().max(200).nullable(), username: z.string().max(24).nullable(), status: z.enum(['active', 'suspended']) }),
  student_profiles: z.object({ id, grade: z.number().int().min(1).max(4), avatar: z.object({ base: z.string().max(20), color: z.string().regex(/^#[0-9A-Fa-f]{6}$/), acc: z.string().max(20) }), daily_goal_min: z.number().int().min(5).max(120), settings: z.record(z.string(), any) }),
  teacher_profiles: z.object({ id, school_name: z.string().max(120) }), classrooms: z.object({ id, teacher_id: id, name: z.string().min(1).max(60), grade: z.number().int().min(1).max(4), join_code: z.string().regex(/^[A-Z0-9]{6}$/), created_at: t }), classroom_students: null,
  categories: z.object({ id, name: z.string().max(60), active: z.boolean(), sort: n }), questions: z.object({ id: z.string().startsWith('e:').max(60), grade: z.number().int().min(1).max(4), category_id: id, type: z.string(), level: z.number().int().min(1).max(10), content: z.record(z.string(), any), status: z.enum(['taslak', 'incelemede', 'yayinda', 'arsiv']), created_by: id, created_at: t }),
  question_attempts: z.object({ id, student_id: id, question_id: z.string().max(160), context: z.enum(['practice', 'lesson', 'exam', 'game', 'daily', 'assignment']), session_id: id.nullable(), response: any, hints: n.max(50), ms: n.max(600000), created_at: t }),
  module_progress: z.object({ id, student_id: id, category_id: id, stage: n.max(12), stars: z.array(n.max(3)).max(12), updated_at: t }),
  practice_sessions: z.object({ id, student_id: id, kind: z.string().max(20), category_id: id.nullable(), game_id: z.string().max(20).nullable(), assignment_id: id.nullable(), total: n.max(100), correct: n.max(100), stars: n.max(3), ms: n.max(86400000), finished_at: t }),
  exams: z.object({ id, title: z.string().min(1).max(120), kind: z.string().max(20), grade: z.number().int().min(1).max(4), question_count: n.min(1).max(60), minutes: n.min(1).max(180), categories: z.array(id), level: n.nullable(), created_by: id, classroom_id: id.nullable(), status: z.enum(['taslak', 'yayinda', 'arsiv']), created_at: t }),
  exam_questions: z.object({ id, exam_id: id, position: n.max(59), question_id: z.string().max(160) }),
  exam_attempts: z.object({ id, exam_id: id.nullable(), student_id: id, title: z.string().max(120), kind: z.string().max(20), question_ids: z.array(z.string().max(160)).min(1).max(60), status: z.enum(['suruyor', 'bitti']), timed: z.boolean(), started_at: t, ends_at: t.nullable(), finished_at: t.nullable(), ms: n }),
  exam_answers: z.object({ id, attempt_id: id, student_id: id, question_id: z.string().max(160), position: n.max(59), response: any, ms: n.max(86400000) }),
  student_achievements: z.object({ id, student_id: id, achievement_id: id, earned_at: t }), daily_tasks: z.object({ id, student_id: id, day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), task_key: z.string().max(40), xp: n.max(60), done_at: t }),
  assignments: z.object({ id, teacher_id: id, classroom_id: id.nullable(), student_id: id.nullable(), title: z.string().min(1).max(120), category_id: id.nullable(), skill_id: id.nullable(), level: n.nullable(), question_count: n.min(1).max(60), exam_id: id.nullable(), due_at: t.nullable(), created_at: t }),
  subscriptions: z.object({ id, owner_id: id, plan: z.enum(['ucretsiz', 'premium', 'kurumsal']), status: z.enum(['aktif', 'bitti']), seats: n, license_key: z.string().max(40).nullable(), provider: z.string().max(20), starts_at: t, ends_at: t.nullable() }),
  content_reports: z.object({ id, reporter_id: id, question_id: z.string().max(160), reason: z.string().max(200), status: z.enum(['acik', 'cozuldu']), created_at: t }), platform_settings: z.object({ id: z.string().max(40), value: any }),
  portfolio_items: z.object({ id, student_id: id, question_id: z.string().max(160), prompt: z.string().max(300), drawing: z.array(z.object({ c: z.string().max(20), w: z.number(), p: z.array(z.number()).max(20000) })).max(400), note: z.string().max(200).nullable(), created_at: t }),
  announcements: z.object({ id, audience: z.enum(['herkes', 'student', 'parent', 'teacher', 'admin']), title: z.string().min(1).max(80), body: z.string().min(1).max(300), active: z.boolean(), created_at: t }), deletion_requests: z.object({ id, requester_id: id, student_id: id.nullable(), status: z.enum(['bekliyor', 'tamamlandi']), created_at: t }),
} as const;
type T = keyof typeof S;
const JSONB = new Set(['avatar', 'settings', 'content', 'response', 'stars_', 'categories', 'question_ids', 'value', 'drawing', 'recent']);
const DEL: Partial<Record<T, string>> = { classroom_students: 'teacher,admin', portfolio_items: 'student', assignments: 'teacher', questions: 'admin', announcements: 'admin' };
/** Yalnızca ekleme kabul eden tablolar: var olan kayıt sessizce korunur (çevrimdışı kuyruk yeniden gönderebilir) */
const INSERT_ONLY = new Set<T>(['question_attempts', 'student_achievements', 'daily_tasks', 'portfolio_items']);
class Refuse extends Error {}
const no = (m: string): never => { throw new Refuse(m); };
async function question(q: Q, qid: string): Promise<Question> { if (!qid.startsWith('e:')) return fromId(qid); const r = (await q.query<{ id: string; grade: number; level: number; content: Question }>('select * from questions where id = $1', [qid])).rows[0]; if (!r) return no('soru bulunamadı'); return { ...r.content, id: r.id, grade: r.grade as Question['grade'], level: r.level }; }
async function upsert(q: Q, table: string, row: Row, only?: string[]) {
  const ks = Object.keys(row), v = ks.map((k) => (row[k] !== null && (JSONB.has(k) || (table === 'module_progress' && k === 'stars')) ? JSON.stringify(row[k]) : row[k])); if (only) { const r = await q.query(`update ${table} set ${only.map((k, i) => `${k} = $${i + 2}`).join(', ')} where id = $1 returning id`, [row.id, ...only.map((k) => v[ks.indexOf(k)])]); if (!r.rows.length) no('kayıt yok ya da yetki yok'); return; }
  const set = ks.filter((k) => k !== 'id').map((k) => `${k} = excluded.${k}`).join(', '); await q.query(`insert into ${table} (${ks.join(', ')}) values (${ks.map((_, i) => `$${i + 1}`).join(', ')}) on conflict ${INSERT_ONLY.has(table as T) ? 'do nothing' : `(id) do update set ${set}`}`, v);
}
/** Ayrıcalıklı (tablo sahibi) işler yalnızca burada: sunucunun hesapladığı beceri düzeyi. */
const asOwner = async <X>(q: Q, uid: string, f: () => Promise<X>) => { await q.query('reset role'); try { return await f(); } finally { await q.query('set local role app_user'); await q.query("select set_config('app.user_id', $1, true)", [uid]); } };
export async function isFree(q: Q, student: string) { return !(await q.query("select 1 from subscriptions s where s.status = 'aktif' and (s.ends_at is null or s.ends_at > now()) and ((s.plan = 'premium' and s.owner_id in (select parent_id from parent_student_relations where student_id = $1)) or (s.plan = 'kurumsal' and s.owner_id in (select c.teacher_id from classrooms c join classroom_students cs on cs.classroom_id = c.id where cs.student_id = $1))) limit 1", [student])).rows.length; }

export interface Op { op: 'upsert' | 'delete'; table: string; row: Row & { id: string } }
/** Bir işlemi kullanıcının rolüyle uygular. q, asUser işlemi içindedir. */
export async function applyOp(q: Q, me: User, o: Op) {
  const table = o.table as T; if (!(table in S)) no('bu tablo yazılamaz');
  if (o.op === 'delete') { if (!DEL[table]?.split(',').includes(me.role)) no('silinemez'); await q.query(`delete from ${table} where id = $1`, [String(o.row.id)]); return; }
  const sch = S[table]; if (!sch) return no('doğrudan eklenemez'); const p = sch.safeParse(o.row); if (!p.success) return no(`alan geçersiz: ${p.error.issues[0]?.path.join('.')}`); const row = p.data as Row & { id: string }; const past = (k: string) => { if (row[k] && Date.parse(row[k] as string) > Date.now() + 300000) row[k] = new Date().toISOString(); };
  switch (table) {
    case 'users': { const { id: uid, ...x } = row; if (uid === me.id) no('kendi hesabın değiştirilemez'); await upsert(q, table, { id: uid, ...x }, Object.keys(x)); return; }
    case 'student_profiles': return upsert(q, table, row, me.role === 'student' ? ['avatar', 'settings'] : me.role === 'parent' ? ['daily_goal_min'] : ['grade', 'daily_goal_min']);
    case 'question_attempts': {
      past('created_at'); const x = await question(q, row.question_id as string); if ((await q.query('select 1 from question_attempts where id = $1', [row.id])).rows.length) return;
      if (row.context !== 'exam' && (await isFree(q, me.id))) { const c = (await q.query<{ n: number }>("select count(*)::int n from question_attempts where student_id = $1 and context <> 'exam' and (created_at at time zone 'Europe/Istanbul')::date = ($2::timestamptz at time zone 'Europe/Istanbul')::date", [me.id, row.created_at])).rows[0].n; if (c >= FREE_DAILY_QUESTIONS) no('günlük ücretsiz sınır doldu'); }
      const open = isOpen(x), correct = open || evaluate(x, row.response as Answer), hints = row.hints as number; const skill = templateOf(x.skill) ? x.skill : no('beceri bilinmiyor');
      const a = { ...row, response: open ? null : row.response, skill_id: skill, category_id: x.category, grade: x.grade, level: x.level, correct, xp: open ? x.xp : correct ? Math.max(4, x.xp - hints * 4) : 1 }; await upsert(q, table, a); if (open) return;
      return asOwner(q, me.id, async () => { const m = (await q.query<Mastery>('select * from skill_mastery where student_id = $1 and skill_id = $2 for update', [me.id, skill])).rows[0]; const { id: _i, ...r } = applyAttempt(m ? { ...m, total_ms: Number(m.total_ms) } : newMastery(me.id, skill), a as unknown as Attempt); await upsert(q, 'skill_mastery', { id: `${me.id}:${skill}`, ...r }); });
    }
    case 'practice_sessions': { past('finished_at'); if (!row.game_id) { const c = (await q.query<{ n: number }>('select count(*)::int n from question_attempts where session_id = $1 and correct', [row.id])).rows[0].n; row.correct = Math.min(row.correct as number, c); row.stars = Math.min(row.stars as number, starsFor(row.correct as number, row.total as number)); } if ((row.correct as number) > (row.total as number)) no('doğru sayısı geçersiz'); return upsert(q, table, row); }
    case 'exam_attempts': { const cur = (await q.query<{ status: string }>('select status from exam_attempts where id = $1', [row.id])).rows[0]; if (cur?.status === 'bitti') return; if (cur) return upsert(q, table, row, ['status', 'finished_at', 'ms']); for (const x of row.question_ids as string[]) await question(q, x); if (row.ends_at && Date.parse(row.ends_at as string) - Date.parse(row.started_at as string) > 181 * 60000) no('süre geçersiz'); return upsert(q, table, row); }
    case 'exam_answers': { const at = (await q.query<{ status: string; question_ids: string[] }>('select status, question_ids from exam_attempts where id = $1 and student_id = $2', [row.attempt_id, me.id])).rows[0] ?? no('sınav bulunamadı'); if (at.status === 'bitti') no('sınav bitti'); if (at.question_ids[row.position as number] !== row.question_id) no('soru sınavda değil'); const res = row.response ?? null; return upsert(q, table, { ...row, response: res, correct: res !== null && evaluate(await question(q, row.question_id as string), res as Answer) }); }
    case 'student_achievements': { const b = BADGES.find((x) => x.id === row.achievement_id) ?? no('rozet yok'); const g = async (tb: string) => (await q.query(`select * from ${tb} where student_id = $1`, [me.id])).rows; const st = { attempts: await g('question_attempts'), sessions: await g('practice_sessions'), exams: await g('exam_attempts'), tasks: [], earned: [] } as unknown as Stats; if (b.value(st) < b.goal) no('rozet koşulu sağlanmadı'); return upsert(q, table, row); }
    case 'questions': if (row.status === 'yayinda' || row.status === 'incelemede') { const d = (row.content as { draft?: EdDraft }).draft; if (!d || checkDraft(d).length) no('soru denetimden geçmedi'); } return upsert(q, table, row);
    case 'exam_questions': await question(q, row.question_id as string); return upsert(q, table, row);
    case 'module_progress': { const c = (await q.query<{ stage: number }>('select stage from module_progress where id = $1', [row.id])).rows[0]; if (c && c.stage > (row.stage as number)) return; if (!c && (row.id as string) !== `${me.id}:${row.category_id}`) no('kimlik geçersiz'); return upsert(q, table, row); }
    case 'deletion_requests': case 'content_reports': if (me.role === 'admin') return upsert(q, table, row, ['status']); return upsert(q, table, { ...row, status: table === 'content_reports' ? 'acik' : 'bekliyor' });
    default: return upsert(q, table, row);
  }
}
export { Refuse };
