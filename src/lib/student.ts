import { useMemo } from 'react';
import type { Grade } from '../config/grades.ts';
import { useTable } from '../data/store.ts';
import { totalStars, totalXp, streak, levelOf, type Stats } from '../domain/rewards.ts';
import { allowedCategories } from '../services/progress.ts';
import { planFor } from '../services/access.ts';
import { useUser } from './auth.tsx';
/** Bir öğrencinin arayüzde gereken bütün türetilmiş verisi */
export function useStudent(idArg?: string) {
  const me = useUser(), id = idArg ?? me.id; const A = useTable('question_attempts'), S = useTable('practice_sessions'), E = useTable('exam_attempts'), T = useTable('daily_tasks'), B = useTable('student_achievements'), M = useTable('skill_mastery'), P = useTable('student_profiles'), U = useTable('users'), MP = useTable('module_progress'); const subs = useTable('subscriptions'), cats = useTable('categories');
  return useMemo(() => { const f = <T extends { student_id: string }>(x: T[]) => x.filter((r) => r.student_id === id); const stats: Stats = { attempts: f(A), sessions: f(S), exams: f(E), tasks: f(T), earned: f(B) }; const xp = totalXp(stats), profile = P.find((p) => p.id === id); return { id, user: U.find((u) => u.id === id), profile, grade: (profile?.grade ?? 1) as Grade, ...stats, stats, mastery: f(M), modules: f(MP), xp, stars: totalStars(stats), streak: streak(stats.attempts), lv: levelOf(xp), allowed: allowedCategories(id), plan: planFor(id) }; }, [id, A, S, E, T, B, M, P, U, MP, subs, cats]);
}
