import type { Attempt, DailyTask, ExamAttempt, Session, StudentAchievement } from '../data/schema.ts';
import { CATEGORIES } from '../config/categories.ts';
import { Rng } from '../engine/rng.ts';
import { addDays, dayKey, sum, weekKey } from '../lib/util.ts';

export const starsFor = (correct: number, total: number) => (total === 0 ? 0 : correct / total >= 0.9 ? 3 : correct / total >= 0.65 ? 2 : 1);
/** Seviye n → n+1 için 100·n XP gerekir. */
export function levelOf(xp: number) { let l = 1, need = 100, left = xp; while (left >= need) { left -= need; l++; need = 100 * l; } return { level: l, into: left, need }; }
export const TITLES = ['Çırak Kaşif', 'Meraklı Gezgin', 'Yıldız Avcısı', 'Gezegen Kaşifi', 'Bulmaca Pilotu', 'Galaksi Kaptanı', 'Bilge Astronot', 'Evren Mimarı'];
export const titleOf = (l: number) => TITLES[Math.min(TITLES.length - 1, Math.floor((l - 1) / 2))];
export interface Stats { attempts: Attempt[]; sessions: Session[]; exams: ExamAttempt[]; tasks: DailyTask[]; earned: StudentAchievement[] }
export const totalXp = (s: Pick<Stats, 'attempts' | 'tasks'>) => sum(s.attempts.map((a) => a.xp)) + sum(s.tasks.map((t) => t.xp));
export const totalStars = (s: Pick<Stats, 'sessions'>) => sum(s.sessions.map((x) => x.stars));
/** Bugün henüz çalışılmadıysa seri dünden sayılır; bir gün ara vermek ceza mesajı üretmez. */
export function streak(attempts: Pick<Attempt, 'created_at'>[], today = new Date()) { const days = new Set(attempts.map((a) => dayKey(a.created_at))); let d = days.has(dayKey(today)) ? today : addDays(today, -1), n = 0; while (days.has(dayKey(d))) { n++; d = addDays(d, -1); } return n; }

export interface Badge { id: string; name: string; desc: string; icon: string; color: string; goal: number; value: (s: Stats) => number }
const cat = (id: string) => (s: Stats) => s.attempts.filter((a) => a.category_id === id && a.correct).length;
const C = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.color]));
export const BADGES: Badge[] = [
  { id: 'ilk-adim', name: 'İlk Adım', desc: 'İlk sorunu çöz', icon: 'Footprints', color: '#F59E0B', goal: 1, value: (s) => s.attempts.length },
  { id: 'on-egzersiz', name: '10 Egzersiz Tamamlandı', desc: '10 egzersiz bitir', icon: 'Medal', color: '#F59E0B', goal: 10, value: (s) => s.sessions.length },
  { id: 'hafiza', name: 'Hafıza Ustası', desc: 'Hafızada 25 doğru', icon: 'Brain', color: C.hafiza, goal: 25, value: cat('hafiza') }, { id: 'mantik', name: 'Mantık Dedektifi', desc: 'Mantıkta 25 doğru', icon: 'Search', color: C.mantik, goal: 25, value: cat('mantik') }, { id: 'sekil', name: 'Şekil Kaşifi', desc: 'Görsel algıda 25 doğru', icon: 'Shapes', color: C.gorsel, goal: 25, value: cat('gorsel') },
  { id: 'dikkat', name: 'Dikkat Şampiyonu', desc: 'Dikkatte 25 doğru', icon: 'Eye', color: C.dikkat, goal: 25, value: cat('dikkat') }, { id: 'sayi', name: 'Sayı Sihirbazı', desc: 'Sayısalda 25 doğru', icon: 'Wand', color: C.sayisal, goal: 25, value: cat('sayisal') }, { id: 'kod', name: 'Kodlama Kahramanı', desc: 'Kodlamada 20 doğru', icon: 'Bot', color: C.kodlama, goal: 20, value: cat('kodlama') },
  { id: 'uzay', name: 'Uzay Kaşifi', desc: 'Uzamsalda 25 doğru', icon: 'Rocket', color: C.uzamsal, goal: 25, value: cat('uzamsal') }, { id: 'soz', name: 'Kelime Kaptanı', desc: 'Sözelde 25 doğru', icon: 'MessageCircle', color: C.sozel, goal: 25, value: cat('sozel') }, { id: 'muzik', name: 'Müzik Kulağı', desc: 'Müzikte 20 doğru', icon: 'Music', color: C.muzik, goal: 20, value: cat('muzik') }, { id: 'sanat', name: 'Hayal Ressamı', desc: '5 çizim tamamla', icon: 'Palette', color: C.sanat, goal: 5, value: (s) => s.attempts.filter((a) => a.category_id === 'sanat' && a.skill_id !== 'ar-renk').length },
  { id: 'ilk-deneme', name: 'İlk Deneme', desc: 'Bir deneme sınavı bitir', icon: 'ClipboardCheck', color: '#3B82F6', goal: 1, value: (s) => s.exams.filter((e) => e.status === 'bitti').length },
  { id: 'gezgin', name: 'Dünya Gezgini', desc: '10 dünyanın hepsinde soru çöz', icon: 'Globe', color: '#22C55E', goal: 10, value: (s) => new Set(s.attempts.map((a) => a.category_id)).size },
  { id: 'oyuncu', name: 'Oyun Kâşifi', desc: '5 farklı zekâ oyunu oyna', icon: 'Gamepad2', color: '#8B5CF6', goal: 5, value: (s) => new Set(s.sessions.map((x) => x.game_id).filter(Boolean)).size },
  { id: 'yuz', name: 'Yüz Soru', desc: '100 soru çöz', icon: 'Trophy', color: '#EC4899', goal: 100, value: (s) => s.attempts.length },
];
export interface Task { key: string; text: string; goal: number; xp: number; period: 'gun' | 'hafta'; day: string; value: number }
export function tasksFor(s: Stats, now = new Date(), allowed: string[] = CATEGORIES.map((c) => c.id)): Task[] {
  const day = dayKey(now), wk = weekKey(now), r = new Rng(`gorev:${day}`); const A = s.attempts.filter((a) => dayKey(a.created_at) === day), S = s.sessions.filter((x) => dayKey(x.finished_at) === day); const WA = s.attempts.filter((a) => dayKey(a.created_at) >= wk), WS = s.sessions.filter((x) => dayKey(x.finished_at) >= wk);
  const [c1, c2] = r.sample(CATEGORIES.filter((c) => allowed.includes(c.id) && c.id !== 'sanat'), 2);
  return [
    { key: 'soru10', text: '10 soru çöz', goal: 10, xp: 20, period: 'gun', day, value: A.length }, { key: `kat-${c1.id}`, text: `${c1.world} dünyasında 5 doğru yap`, goal: 5, xp: 25, period: 'gun', day, value: A.filter((a) => a.category_id === c1.id && a.correct).length },
    r.bool() ? { key: 'oyun', text: 'Bir zekâ oyunu bitir', goal: 1, xp: 15, period: 'gun', day, value: S.filter((x) => x.game_id).length } : { key: `kat-${c2.id}`, text: `${c2.name} çalış: 4 soru çöz`, goal: 4, xp: 15, period: 'gun', day, value: A.filter((a) => a.category_id === c2.id).length },
    { key: 'h-gun', text: 'Bu hafta 4 farklı gün çalış', goal: 4, xp: 60, period: 'hafta', day: wk, value: new Set(WA.map((a) => dayKey(a.created_at))).size }, { key: 'h-dunya', text: 'Bu hafta 5 farklı dünyayı ziyaret et', goal: 5, xp: 50, period: 'hafta', day: wk, value: new Set(WA.map((a) => a.category_id)).size }, { key: 'h-yildiz', text: 'Bu hafta 15 yıldız topla', goal: 15, xp: 50, period: 'hafta', day: wk, value: sum(WS.map((x) => x.stars)) },
  ];
}
export interface Accessory { id: string; name: string; level: number }
export const ACCESSORIES: Accessory[] = [{ id: 'yok', name: 'Sade', level: 1 }, { id: 'kask', name: 'Uzay kaskı', level: 1 }, { id: 'fular', name: 'Fular', level: 2 }, { id: 'gozluk', name: 'Gözlük', level: 3 }, { id: 'sapka', name: 'Kaşif şapkası', level: 4 }, { id: 'kulaklik', name: 'Kulaklık', level: 5 }, { id: 'tac', name: 'Yıldız tacı', level: 7 }, { id: 'pelerin', name: 'Pelerin', level: 9 }];
export const AVATAR_BASES = [{ id: 'baykus', name: 'Baykuş' }, { id: 'robot', name: 'Robot' }, { id: 'kedi', name: 'Kedi' }, { id: 'uzayli', name: 'Uzaylı' }];
export const AVATAR_COLORS = ['#8B5CF6', '#3B82F6', '#22C55E', '#F59E0B', '#EC4899', '#06B6D4'];
