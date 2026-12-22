import type { Grade } from '../config/grades.ts';
import { AVATAR_COLORS } from '../domain/rewards.ts';
import type { Role, User } from '../data/schema.ts';
import { disk, store, type Op } from '../data/store.ts';
import { nowIso, uid } from '../lib/util.ts';

export interface NewStudent { name: string; username: string; pin: string; grade: Grade; consent: boolean; classroomId?: string }
/** Kimlik doğrulama ve yetki gerektiren hesap işlemleri. Demo ve sunucu aynı sözleşmeyi uygular. */
export interface Backend {
  mode: 'demo' | 'sunucu';
  restore(): Promise<User | null>;
  login(identifier: string, secret: string): Promise<User>;
  register(r: { role: 'parent' | 'teacher'; name: string; email: string; password: string; consent: boolean }): Promise<User>;
  logout(): Promise<void>;
  createStudent(actor: User, s: NewStudent): Promise<string>;
  joinClass(actor: User, code: string, studentId: string): Promise<void>;
  setSecret(actor: User, userId: string, secret: string): Promise<void>;
  deleteStudent(actor: User, studentId: string): Promise<void>;
}
export class UserError extends Error {}
const bad = (m: string): never => { throw new UserError(m); };
export const norm = (s: string) => s.trim().toLocaleLowerCase('tr');
export function checkStudent(s: NewStudent) {
  if (s.name.trim().length < 2) bad('Öğrencinin adını yaz.');
  if (!/^[a-zçğıöşü0-9._]{3,24}$/.test(norm(s.username))) bad('Kullanıcı adı 3-24 karakter olmalı; harf, rakam, nokta ve alt çizgi kullanabilirsin.');
  if (!/^\d{4,8}$/.test(s.pin)) bad('Şifre 4-8 rakamdan oluşmalı.');
  if (!s.consent) bad('Devam etmek için veli onayı gerekli.');
}
export function checkAdult(r: { name: string; email: string; password: string; consent: boolean }) {
  if (r.name.trim().length < 2) bad('Adını yaz.'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(r.email.trim())) bad('Geçerli bir e-posta adresi yaz.');
  if (r.password.length < 8) bad('Şifre en az 8 karakter olmalı.'); if (!r.consent) bad('Devam etmek için aydınlatma metnini onayla.');
}
export const DATA_TABLES = ['question_attempts', 'module_progress', 'practice_sessions', 'exam_attempts', 'exam_answers', 'skill_mastery', 'student_achievements', 'daily_tasks', 'portfolio_items', 'parent_student_relations', 'classroom_students', 'consent_records', 'activity_logs', 'assignments', 'deletion_requests'] as const;

/* ---------- Demo: her şey bu tarayıcıda kalır ---------- */
interface Cred { id: string; salt: string; hash: string }
async function digest(salt: string, secret: string) {
  const data = new TextEncoder().encode(`${salt}:${secret}`);
  if (globalThis.crypto?.subtle) { let b = await crypto.subtle.digest('SHA-256', data); for (let i = 0; i < 500; i++) b = await crypto.subtle.digest('SHA-256', b); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  return bad('Bu tarayıcı güvenli giriş için gerekli özelliği desteklemiyor. Sayfayı https üzerinden aç.');
}
const creds = (): Cred[] => JSON.parse(disk.get('_cred') ?? '[]');
export async function setCred(id: string, secret: string) { const salt = uid(); const c = { id, salt, hash: await digest(salt, secret) }; disk.set('_cred', JSON.stringify([...creds().filter((x) => x.id !== id), c])); }
const taken = (f: 'email' | 'username', v: string) => store.all('users').some((u) => norm(u[f] ?? '') === norm(v));

function checkSeats(teacherId: string) { const sub = store.all('subscriptions').find((s) => s.owner_id === teacherId && s.plan === 'kurumsal' && s.status === 'aktif'); if (!sub) return; const cs = new Set(store.find('classrooms', (c) => c.teacher_id === teacherId).map((c) => c.id)); if (new Set(store.find('classroom_students', (x) => cs.has(x.classroom_id)).map((x) => x.student_id)).size >= sub.seats) bad('Kurumsal lisanstaki öğrenci sayısı doldu. Yöneticiden koltuk ekletebilirsin.'); }
export const demoBackend: Backend = {
  mode: 'demo',
  async restore() { const id = disk.get('_session'); const u = id ? store.get('users', id) : undefined; return u?.status === 'active' ? u : null; },
  async login(identifier, secret) {
    const lock = JSON.parse(disk.get('_lock') ?? '{"n":0,"t":0}') as { n: number; t: number }; if (lock.n >= 5 && Date.now() - lock.t < 60000) bad('Çok fazla deneme yapıldı. Bir dakika sonra tekrar dene.');
    const u = store.all('users').find((x) => [x.email, x.username].some((v) => v && norm(v) === norm(identifier))); const c = u && creds().find((x) => x.id === u.id);
    if (!u || !c || (await digest(c.salt, secret)) !== c.hash) { disk.set('_lock', JSON.stringify({ n: Date.now() - lock.t > 60000 ? 1 : lock.n + 1, t: Date.now() })); return bad('Kullanıcı adı ya da şifre eşleşmedi.'); }
    if (u.status !== 'active') bad('Bu hesap askıya alınmış. Destek ekibine yaz.'); disk.del('_lock'); disk.set('_session', u.id); return u;
  },
  async register(r) {
    checkAdult(r); if (taken('email', r.email)) bad('Bu e-posta ile bir hesap var. Giriş yapmayı dene.');
    const u: User = { id: uid(), role: r.role, display_name: r.name.trim(), email: norm(r.email), username: null, status: 'active', created_at: nowIso() }; await setCred(u.id, r.password); store.put('users', u); if (r.role === 'teacher') store.put('teacher_profiles', { id: u.id, school_name: '' });
    store.put('subscriptions', { id: uid(), owner_id: u.id, plan: 'ucretsiz', status: 'aktif', seats: 0, license_key: null, provider: 'yok', starts_at: nowIso(), ends_at: null }); disk.set('_session', u.id); return u;
  },
  async logout() { disk.del('_session'); },
  async createStudent(actor, s) {
    checkStudent(s); if (!['parent', 'teacher'].includes(actor.role)) bad('Öğrenci hesabını veli ya da öğretmen açabilir.'); if (taken('username', s.username)) bad('Bu kullanıcı adı alınmış. Başka bir tane dene.');
    if (actor.role === 'teacher' && store.get('classrooms', s.classroomId ?? '')?.teacher_id !== actor.id) bad('Önce öğrencinin ekleneceği sınıfı seç.');
    if (actor.role === 'teacher') checkSeats(actor.id);
    const id = uid(), t = nowIso(); await setCred(id, s.pin);
    store.put('users', { id, role: 'student', display_name: s.name.trim(), email: null, username: norm(s.username), status: 'active', created_at: t });
    store.put('student_profiles', { id, grade: s.grade, avatar: { base: 'baykus', color: AVATAR_COLORS[Math.floor(Math.random() * 6)], acc: 'yok' }, daily_goal_min: 20, settings: {}, consent_ok: true, created_at: t });
    store.put('consent_records', { id: uid(), student_id: id, given_by: actor.id, kind: actor.role === 'parent' ? 'veli-onayi' : 'kurum-beyani', version: '2026-1', granted: true, created_at: t });
    if (actor.role === 'parent') store.put('parent_student_relations', { id: uid(), parent_id: actor.id, student_id: id }); else store.put('classroom_students', { id: uid(), classroom_id: s.classroomId!, student_id: id }); return id;
  },
  async joinClass(actor, code, studentId) {
    if (!store.all('parent_student_relations').some((r) => r.parent_id === actor.id && r.student_id === studentId)) bad('Bu öğrenci senin hesabına bağlı değil.');
    const c = store.all('classrooms').find((x) => x.join_code === code.trim().toUpperCase()) ?? bad('Bu kodla bir sınıf bulunamadı.'); if (store.all('classroom_students').some((x) => x.classroom_id === c.id && x.student_id === studentId)) bad('Öğrenci zaten bu sınıfta.'); checkSeats(c.teacher_id); store.put('classroom_students', { id: uid(), classroom_id: c.id, student_id: studentId });
  },
  async setSecret(actor, userId, secret) {
    const rel = store.all('parent_student_relations').some((r) => r.parent_id === actor.id && r.student_id === userId); if (actor.id !== userId && !rel && actor.role !== 'admin') bad('Bu hesabın şifresini değiştirme yetkin yok.');
    const u = store.get('users', userId)!; if (u.role === 'student' ? !/^\d{4,8}$/.test(secret) : secret.length < 8) bad(u.role === 'student' ? 'Şifre 4-8 rakamdan oluşmalı.' : 'Şifre en az 8 karakter olmalı.'); await setCred(userId, secret);
  },
  async deleteStudent(actor, id) {
    if (actor.role !== 'admin' && !store.all('parent_student_relations').some((r) => r.parent_id === actor.id && r.student_id === id)) bad('Bu öğrencinin verilerini silme yetkin yok.');
    for (const t of DATA_TABLES) store.del(t, ...(store.all(t) as { id: string; student_id: string | null }[]).filter((x) => x.student_id === id).map((x) => x.id)); store.del('student_profiles', id); store.del('users', id); disk.set('_cred', JSON.stringify(creds().filter((x) => x.id !== id)));
  },
};

/* ---------- Sunucu: önce yerel, sonra eşitleme ---------- */
/** Boş: demo. "/": arayüzle aynı adresteki sunucu. Aksi halde sunucunun tam adresi. */
const RAW = (import.meta.env?.VITE_API_URL as string | undefined) ?? ''; const API = RAW.replace(/\/$/, '');
async function call<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(API + path, { method: body === undefined ? 'GET' : 'POST', credentials: 'include', headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(r.status === 401 || r.status === 400 || r.status === 403 || r.status === 409 || r.status === 429 ? new UserError(j.error ?? 'İstek tamamlanamadı.') : new Error(`Sunucu hatası (${r.status})`), { code: r.status }); return j as T;
}
/** İstemcinin değil sunucunun yazdığı tablolar: kuyruğa alınmaz */
const SERVER_ONLY = new Set(['skill_mastery', 'activity_logs']);
export const outbox = {
  key: () => `_outbox:${disk.get('_session') ?? ''}`,
  list(): Op[] { return JSON.parse(disk.get(this.key()) ?? '[]'); },
  push(op: Op) { if (SERVER_ONLY.has(op.table)) return; /* Sınav kaydı cevaplardan önce ulaşmalı: sırası bozulmasın diye birleştirilmez */ const xs = this.list().filter((x) => !(op.table !== 'exam_attempts' && x.table === op.table && x.row.id === op.row.id && x.op === 'upsert' && op.op === 'upsert')); disk.set(this.key(), JSON.stringify([...xs, op])); void this.flush(); },
  busy: false,
  /** Reddedilen işlemler atılır ve sayılır; ağ hatasında kuyruk aynen korunur. */
  async flush(send: (ops: Op[]) => Promise<{ rejected: string[] }> = (ops) => call('/api/sync', { ops })) {
    if (this.busy || (typeof navigator !== 'undefined' && navigator.onLine === false)) return; this.busy = true;
    let size = 100; try { for (;;) { const batch = this.list().slice(0, size); if (!batch.length) break; let r: { rejected: string[] }; try { r = await send(batch); } catch (e) { /* Paket biçim ya da boyut yüzünden kabul edilmediyse küçült; tek kayıt da geçmiyorsa kuyruğu tıkamasın */ const c = (e as { code?: number }).code; if (c !== 400 && c !== 413) throw e; if (batch.length > 1) { size = Math.ceil(batch.length / 2); continue; } r = { rejected: [batch[0].row.id] }; } if (r.rejected.length) console.warn('Sunucu bazı kayıtları kabul etmedi', r.rejected); const sent = new Set(batch.map((x) => JSON.stringify(x))); disk.set(this.key(), JSON.stringify(this.list().filter((x) => !sent.has(JSON.stringify(x))))); } } catch { /* çevrim dışı: sonra yeniden denenir */ } finally { this.busy = false; }
  },
};
async function pull() { store.replaceAll(await call('/api/snapshot')); }
const refresh = async () => { await outbox.flush(); if (!outbox.list().length) await pull(); };
/** Giriş yapılmamışken yalnızca marka ve sınav türü gibi herkese açık ayarlar */
const publicSettings = async () => store.replaceAll(await call<{ platform_settings: never[] }>('/api/public').catch(() => ({})));
export const httpBackend: Backend = {
  mode: 'sunucu',
  async restore() { try { const { user } = await call<{ user: User | null }>('/api/me'); if (!user) { disk.del('_session'); await publicSettings(); return null; } disk.set('_session', user.id); await refresh(); return user; } catch { const id = disk.get('_session'); return id ? store.get('users', id) ?? null : null; } },
  async login(identifier, secret) { const { user } = await call<{ user: User }>('/api/auth/login', { identifier, secret }); disk.set('_session', user.id); await refresh(); return user; },
  async register(r) { checkAdult(r); const { user } = await call<{ user: User }>('/api/auth/register', r); disk.set('_session', user.id); await pull(); return user; },
  async logout() { await outbox.flush(); await call('/api/auth/logout', {}).catch(() => {}); disk.del('_session'); await publicSettings(); },
  async createStudent(_a, s) { checkStudent(s); const { id } = await call<{ id: string }>('/api/students', s); await refresh(); return id; },
  async joinClass(_a, code, student_id) { await call('/api/classrooms/join', { code, student_id }); await refresh(); },
  async setSecret(_a, user_id, secret) { await call('/api/auth/secret', { user_id, secret }); },
  async deleteStudent(_a, id) { await call(`/api/students/${id}/delete`, {}); await refresh(); },
};
export const backend: Backend = RAW ? httpBackend : demoBackend;
if (RAW && typeof window !== 'undefined') { store.onOp = (op) => outbox.push(op); window.addEventListener('online', () => void outbox.flush()); }
export const homeOf = (r: Role) => ({ student: '/ogrenci', parent: '/veli', teacher: '/ogretmen', admin: '/yonetici' })[r];
