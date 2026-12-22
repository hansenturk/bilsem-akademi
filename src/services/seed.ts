import { CATEGORIES } from '../config/categories.ts';
import type { Grade } from '../config/grades.ts';
import type { Attempt, Mastery, Role, Session, Tables } from '../data/schema.ts';
import { disk, store } from '../data/store.ts';
import { applyAttempt, newMastery } from '../domain/adaptive.ts';
import { starsFor } from '../domain/rewards.ts';
import { questionId, templatesFor } from '../engine/index.ts';
import { Rng } from '../engine/rng.ts';
import { addDays } from '../lib/util.ts';
import { setCred } from './backend.ts';
import { settle } from './progress.ts';

export const DEMO_LOGINS: { role: Role; id: string; secret: string; label: string }[] = [
  { role: 'student', id: 'deniz', secret: '1234', label: 'Deniz, 2. sınıf' }, { role: 'student', id: 'ada', secret: '1234', label: 'Ada, 1. sınıf' }, { role: 'student', id: 'kerem', secret: '1234', label: 'Kerem, 4. sınıf' },
  { role: 'parent', id: 'veli@demo.test', secret: 'demo-veli', label: 'Demo veli' }, { role: 'teacher', id: 'ogretmen@demo.test', secret: 'demo-ogretmen', label: 'Demo öğretmen' }, { role: 'admin', id: 'yonetici@demo.test', secret: 'demo-yonetici', label: 'Demo yönetici' },
];
/** Örnek geçmiş: grafiklerin boş görünmemesi için üretilir, gerçek öğrenci verisi değildir. */
export function sampleHistory(id: string, grade: Grade, days: number, skillBias: Record<string, number>, seed: string) {
  const r = new Rng(seed), attempts: Attempt[] = [], sessions: Session[] = [], mastery = new Map<string, Mastery>();
  for (let d = days; d >= 1; d--) {
    if (r.bool(0.28)) continue; const day = addDays(new Date(), -d); day.setHours(16, r.int(0, 50), 0, 0); let t = day.getTime();
    for (let s = 0; s < r.int(1, 3); s++) {
      const c = r.pick(CATEGORIES.filter((x) => x.id !== 'sanat')), pool = templatesFor(grade, c.id).filter((x) => !x.open), n = r.int(5, 8), sid = `ornek-${id}-${d}-${s}`; let ok = 0; const t0 = t;
      for (let i = 0; i < n; i++) { const tp = r.pick(pool), key = `${id}:${tp.id}`, m = mastery.get(key) ?? newMastery(id, tp.id); const correct = r.bool(Math.min(0.97, 0.66 + (skillBias[c.id] ?? 0) + (days - d) * 0.005)); const ms = r.int(9000, 42000); t += ms; const a: Attempt = { id: `${sid}-${i}`, student_id: id, question_id: questionId(tp.id, grade, m.level, `ornek-${d}-${s}-${i}`), skill_id: tp.id, category_id: c.id, grade, level: m.level, context: 'practice', session_id: sid, response: null, correct, hints: correct && r.bool(0.12) ? 1 : 0, ms, xp: correct ? 8 + m.level * 2 : 1, created_at: new Date(t).toISOString() }; attempts.push(a); mastery.set(key, applyAttempt(m, a)); ok += Number(correct); }
      sessions.push({ id: sid, student_id: id, kind: 'practice', category_id: c.id, game_id: null, assignment_id: null, total: n, correct: ok, stars: starsFor(ok, n), ms: t - t0, finished_at: new Date(t).toISOString() });
    }
  }
  return { attempts, sessions, mastery: [...mastery.values()] };
}
export async function seedDemo() {
  if (disk.get('_seeded')) return; const t = new Date().toISOString(); const U = (id: string, role: Role, display_name: string, login: string): Tables['users'] => ({ id, role, display_name, email: login.includes('@') ? login : null, username: login.includes('@') ? null : login, status: 'active', created_at: t });
  store.put('users', U('d-deniz', 'student', 'Deniz', 'deniz'), U('d-ada', 'student', 'Ada', 'ada'), U('d-kerem', 'student', 'Kerem', 'kerem'), U('d-veli', 'parent', 'Demo Veli', 'veli@demo.test'), U('d-ogr', 'teacher', 'Demo Öğretmen', 'ogretmen@demo.test'), U('d-yon', 'admin', 'Demo Yönetici', 'yonetici@demo.test'));
  const P = (id: string, grade: Grade, base: string, color: string, acc: string): Tables['student_profiles'] => ({ id, grade, avatar: { base, color, acc }, daily_goal_min: 20, settings: {}, consent_ok: true, created_at: t }); store.put('student_profiles', P('d-deniz', 2, 'baykus', '#8B5CF6', 'kask'), P('d-ada', 1, 'kedi', '#F59E0B', 'yok'), P('d-kerem', 4, 'robot', '#3B82F6', 'yok'));
  store.put('parent_student_relations', { id: 'd-r1', parent_id: 'd-veli', student_id: 'd-deniz' }, { id: 'd-r2', parent_id: 'd-veli', student_id: 'd-ada' }); store.put('teacher_profiles', { id: 'd-ogr', school_name: 'Örnek İlkokulu' });
  store.put('classrooms', { id: 'd-c1', teacher_id: 'd-ogr', name: '2-A Zihin Atölyesi', grade: 2, join_code: 'BLG2A7', created_at: t }); store.put('classroom_students', { id: 'd-cs1', classroom_id: 'd-c1', student_id: 'd-deniz' }, { id: 'd-cs2', classroom_id: 'd-c1', student_id: 'd-kerem' });
  store.put('subscriptions', { id: 'd-s1', owner_id: 'd-veli', plan: 'premium', status: 'aktif', seats: 0, license_key: null, provider: 'demo', starts_at: t, ends_at: null }, { id: 'd-s2', owner_id: 'd-ogr', plan: 'kurumsal', status: 'aktif', seats: 40, license_key: 'DEMO-KURUM', provider: 'demo', starts_at: t, ends_at: null });
  store.put('consent_records', ...['d-deniz', 'd-ada', 'd-kerem'].map((s) => ({ id: `d-k-${s}`, student_id: s, given_by: s === 'd-kerem' ? 'd-ogr' : 'd-veli', kind: 'veli-onayi', version: '2026-1', granted: true, created_at: t })));
  for (const [id, g, days, bias] of [['d-deniz', 2, 24, { mantik: 0.2, gorsel: 0.15, uzamsal: -0.18, muzik: -0.1 }], ['d-ada', 1, 9, { hafiza: 0.2, sayisal: -0.15 }], ['d-kerem', 4, 16, { kodlama: 0.22, sozel: -0.2 }]] as [string, Grade, number, Record<string, number>][]) { const h = sampleHistory(id, g, days, bias, id); store.put('question_attempts', ...h.attempts); store.put('practice_sessions', ...h.sessions); store.put('skill_mastery', ...h.mastery); }
  store.put('module_progress', ...([['d-deniz', 'mantik', [3, 3, 2, 3, 2]], ['d-deniz', 'gorsel', [3, 2, 3]], ['d-ada', 'gorsel', [3, 3]], ['d-kerem', 'kodlama', [3, 3, 3, 2]]] as [string, string, number[]][]).map(([st, c, stars]) => ({ id: `${st}:${c}`, student_id: st, category_id: c, stage: stars.length, stars, updated_at: t })));
  const due = addDays(new Date(), 5).toISOString(); store.put('assignments', { id: 'd-a1', teacher_id: 'd-ogr', classroom_id: 'd-c1', student_id: null, title: 'Simetri ve ayna çalışması', category_id: 'uzamsal', skill_id: null, level: 2, question_count: 6, exam_id: null, due_at: due, created_at: t }); store.put('announcements', { id: 'd-d1', audience: 'herkes', title: 'Demo ortamına hoş geldin', body: 'Buradaki geçmiş veriler örnektir. Yaptığın çalışmalar bu tarayıcıda saklanır.', active: true, created_at: t });
  for (const l of DEMO_LOGINS) { const u = store.all('users').find((x) => x.email === l.id || x.username === l.id)!; await setCred(u.id, l.secret); } ['d-deniz', 'd-ada', 'd-kerem'].forEach(settle); disk.set('_seeded', '1');
}
