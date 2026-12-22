import type { Attempt, Session } from '../data/schema.ts';
import { GAMES } from '../games/catalog.ts';
import { dayKey, pct, sum } from '../lib/util.ts';
const ENGINE = new Set(GAMES.filter((g) => g.skills).map((g) => g.id));
/** Ekran süresi: çözülen sorular + kendi arayüzü olan oyunlar (motor tabanlı oyunların süresi sorularda sayılıdır) */
export const screenMs = (a: Pick<Attempt, 'ms'>[], s: Pick<Session, 'ms' | 'game_id'>[]) => sum(a.map((x) => x.ms)) + sum(s.filter((x) => x.game_id && !ENGINE.has(x.game_id)).map((x) => x.ms));
export interface Period { from: string; to: string; questions: number; rate: number; ms: number; days: number; sessions: number }
/** from/to: yerel gün anahtarı, uçlar dahil */
export function period(attempts: Attempt[], sessions: Session[], from: string, to: string): Period { const inn = (d: string) => { const k = dayKey(d); return k >= from && k <= to; }; const a = attempts.filter((x) => inn(x.created_at)), s = sessions.filter((x) => inn(x.finished_at)); return { from, to, questions: a.length, rate: pct(a.filter((x) => x.correct).length, a.length), ms: screenMs(a, s), days: new Set(a.map((x) => dayKey(x.created_at))).size, sessions: s.length }; }
/** Excel'in Türkçe sürümü için noktalı virgül ayracı; formül başlatan hücreler etkisizleştirilir. */
export const toCsv = (rows: (string | number)[][]) => '\uFEFF' + rows.map((r) => r.map((c) => { let t = String(c); if (/^[=+\-@\t\r]/.test(t) && typeof c !== 'number') t = `'${t}`; return `"${t.replace(/"/g, '""')}"`; }).join(';')).join('\r\n');
