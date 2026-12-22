import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import type { Db, Q } from './db.ts';
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const derive = (secret: string, salt: string) => new Promise<Buffer>((ok, no) => scrypt(secret, salt, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? no(e) : ok(k))));
export async function setSecret(q: Q, userId: string, secret: string) { const salt = randomBytes(16).toString('hex'); const hash = (await derive(secret, salt)).toString('hex'); await q.query('insert into credentials (user_id, salt, hash) values ($1,$2,$3) on conflict (user_id) do update set salt = $2, hash = $3, failed = 0, locked_until = null', [userId, salt, hash]); await q.query('delete from sessions where user_id = $1', [userId]); }
const DUMMY = { salt: 'yok', hash: '0'.repeat(128) };
/** Hesap yoksa da aynı süreyi harcar; 5. hatalı denemeden sonra hesap 1, 2, 4... en çok 60 dakika kilitlenir (4 haneli şifre denenerek bulunamasın). */
export async function verify(db: Db, userId: string | null, secret: string): Promise<'ok' | 'hatali' | 'kilitli'> {
  const c = userId ? (await db.query<{ salt: string; hash: string; failed: number; locked_until: Date | null }>('select * from credentials where user_id = $1', [userId])).rows[0] : undefined; if (c?.locked_until && +new Date(c.locked_until) > Date.now()) return 'kilitli';
  const use = c ?? DUMMY; const ok = timingSafeEqual(await derive(secret, use.salt), Buffer.from(use.hash, 'hex')) && !!c; if (!c) return 'hatali';
  if (ok) await db.query('update credentials set failed = 0, locked_until = null where user_id = $1', [userId]); else await db.query("update credentials set failed = failed + 1, locked_until = case when failed + 1 >= 5 then now() + least(60, power(2, least(failed - 4, 6))) * interval '1 minute' else null end where user_id = $1", [userId]); return ok ? 'ok' : 'hatali';
}
export async function newSession(db: Q, userId: string, days: number) { const t = randomBytes(32).toString('base64url'); await db.query("insert into sessions (token_hash, user_id, expires_at) values ($1,$2, now() + ($3 || ' days')::interval)", [sha(t), userId, String(days)]); return t; }
