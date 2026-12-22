import type { Grade } from '../config/grades.ts';
import type { Answer, Question } from '../engine/types.ts';

export type Role = 'student' | 'parent' | 'teacher' | 'admin';
export interface User { id: string; role: Role; display_name: string; email: string | null; username: string | null; status: 'active' | 'suspended'; created_at: string }
export interface Avatar { base: string; color: string; acc: string }
export interface StudentProfile { id: string; grade: Grade; avatar: Avatar; daily_goal_min: number; settings: Record<string, unknown>; consent_ok: boolean; created_at: string }
export interface Relation { id: string; parent_id: string; student_id: string }
export interface TeacherProfile { id: string; school_name: string }
export interface Classroom { id: string; teacher_id: string; name: string; grade: Grade; join_code: string; created_at: string }
export interface ClassroomStudent { id: string; classroom_id: string; student_id: string }
export interface CategoryRow { id: string; name: string; active: boolean; sort: number }
export type QStatus = 'taslak' | 'incelemede' | 'yayinda' | 'arsiv';
export interface QuestionRow { id: string; grade: Grade; category_id: string; type: string; level: number; content: Partial<Question>; status: QStatus; created_by: string; created_at: string }
export type AttemptCtx = 'practice' | 'lesson' | 'exam' | 'game' | 'daily' | 'assignment';
export interface Attempt { id: string; student_id: string; question_id: string; skill_id: string; category_id: string; grade: number; level: number; context: AttemptCtx; session_id: string | null; response: Answer; correct: boolean; hints: number; ms: number; xp: number; created_at: string }
export interface ModuleProgress { id: string; student_id: string; category_id: string; stage: number; stars: number[]; updated_at: string }
export interface Session { id: string; student_id: string; kind: AttemptCtx; category_id: string | null; game_id: string | null; assignment_id: string | null; total: number; correct: number; stars: number; ms: number; finished_at: string }
export interface Exam { id: string; title: string; kind: string; grade: Grade; question_count: number; minutes: number; categories: string[]; level: number | null; created_by: string | null; classroom_id: string | null; status: string; created_at: string }
export interface ExamQuestion { id: string; exam_id: string; position: number; question_id: string }
export interface ExamAttempt { id: string; exam_id: string | null; student_id: string; title: string; kind: string; question_ids: string[]; status: 'suruyor' | 'bitti'; timed: boolean; started_at: string; ends_at: string | null; finished_at: string | null; ms: number }
export interface ExamAnswer { id: string; attempt_id: string; student_id: string; question_id: string; position: number; response: Answer; correct: boolean; ms: number }
export interface Mastery { id: string; student_id: string; skill_id: string; level: number; recent: number[]; attempts: number; correct: number; hints: number; total_ms: number; suggest_lesson: boolean; updated_at: string }
export interface StudentAchievement { id: string; student_id: string; achievement_id: string; earned_at: string }
export interface DailyTask { id: string; student_id: string; day: string; task_key: string; xp: number; done_at: string }
export interface Assignment { id: string; teacher_id: string; classroom_id: string | null; student_id: string | null; title: string; category_id: string | null; skill_id: string | null; level: number | null; question_count: number; exam_id: string | null; due_at: string | null; created_at: string }
export type Plan = 'ucretsiz' | 'premium' | 'kurumsal';
export interface Subscription { id: string; owner_id: string; plan: Plan; status: 'aktif' | 'bitti'; seats: number; license_key: string | null; provider: string; starts_at: string; ends_at: string | null }
export interface ActivityLog { id: string; actor_id: string; student_id: string | null; action: string; detail: string; created_at: string }
export interface ContentReport { id: string; reporter_id: string; question_id: string; reason: string; status: 'acik' | 'cozuldu'; created_at: string }
export interface Consent { id: string; student_id: string; given_by: string; kind: string; version: string; granted: boolean; created_at: string }
export interface Setting { id: string; value: unknown }
export interface Portfolio { id: string; student_id: string; question_id: string; prompt: string; drawing: Stroke[]; note: string | null; created_at: string }
export interface Stroke { c: string; w: number; p: number[] }
export interface Announcement { id: string; audience: 'herkes' | Role; title: string; body: string; active: boolean; created_at: string }
export interface DeletionRequest { id: string; requester_id: string; student_id: string | null; status: 'bekliyor' | 'tamamlandi'; created_at: string }

export interface Tables {
  users: User; student_profiles: StudentProfile; parent_student_relations: Relation; teacher_profiles: TeacherProfile; classrooms: Classroom; classroom_students: ClassroomStudent; categories: CategoryRow; questions: QuestionRow; question_attempts: Attempt; module_progress: ModuleProgress; practice_sessions: Session; exams: Exam; exam_questions: ExamQuestion; exam_attempts: ExamAttempt; exam_answers: ExamAnswer; skill_mastery: Mastery; student_achievements: StudentAchievement; daily_tasks: DailyTask; assignments: Assignment; subscriptions: Subscription; activity_logs: ActivityLog; content_reports: ContentReport; consent_records: Consent; platform_settings: Setting; portfolio_items: Portfolio; announcements: Announcement; deletion_requests: DeletionRequest;
}
export type TableName = keyof Tables;
export const TABLES: TableName[] = ['users', 'student_profiles', 'parent_student_relations', 'teacher_profiles', 'classrooms', 'classroom_students', 'categories', 'questions', 'question_attempts', 'module_progress', 'practice_sessions', 'exams', 'exam_questions', 'exam_attempts', 'exam_answers', 'skill_mastery', 'student_achievements', 'daily_tasks', 'assignments', 'subscriptions', 'activity_logs', 'content_reports', 'consent_records', 'platform_settings', 'portfolio_items', 'announcements', 'deletion_requests'];
