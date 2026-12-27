import type { User } from '../data/schema.ts';
import { store } from '../data/store.ts';

/** Yetki kuralları. Sunucuda aynı kurallar PostgreSQL satır düzeyi güvenliğiyle (db/schema.sql) uygulanır. */
export function visibleStudentIds(actor: User): string[] {
  if (actor.role === 'student') return [actor.id];
  if (actor.role === 'parent') return store.find('parent_student_relations', (r) => r.parent_id === actor.id).map((r) => r.student_id);
  if (actor.role === 'teacher') { const cs = new Set(store.find('classrooms', (c) => c.teacher_id === actor.id).map((c) => c.id)); return [...new Set(store.find('classroom_students', (x) => cs.has(x.classroom_id)).map((x) => x.student_id))]; }
  return store.all('student_profiles').map((s) => s.id);
}
export const canView = (actor: User, studentId: string) => visibleStudentIds(actor).includes(studentId);
export function assertCanView(actor: User, studentId: string) { if (!canView(actor, studentId)) throw new Error('Bu öğrencinin verilerine erişim yetkin yok.'); }
