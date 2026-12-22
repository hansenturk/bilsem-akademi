import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { setSecret } from './auth.ts';
import { buildApp } from './app.ts';
import { migrate, openDb } from './db.ts';
const E = process.env; const prod = E.NODE_ENV === 'production'; if (prod && !E.DATABASE_URL) throw new Error('Üretimde DATABASE_URL zorunlu.');
const dir = E.DATA_DIR ?? '.data/pglite'; if (!E.DATABASE_URL && !dir.startsWith('memory:')) mkdirSync(dir, { recursive: true }); const db = await openDb(E.DATABASE_URL, dir); await migrate(db);
if (E.ADMIN_EMAIL && E.ADMIN_PASSWORD) { if (E.ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD en az 12 karakter olmalı.'); if (!(await db.query("select 1 from users where role = 'admin'")).rows.length) await db.tx(async (q) => { const id = randomUUID(); await q.query("insert into users (id, role, display_name, email) values ($1,'admin','Yönetici',$2)", [id, E.ADMIN_EMAIL!.toLowerCase()]); await setSecret(q, id, E.ADMIN_PASSWORD!); }); }
const app = await buildApp(db, { secure: prod && E.COOKIE_SECURE !== '0', staticDir: E.STATIC_DIR ?? 'dist', trustProxy: E.TRUST_PROXY === '1', origins: E.ALLOWED_ORIGINS?.split(',').filter(Boolean) }); const port = Number(E.PORT ?? 8787); await app.listen({ port, host: E.HOST ?? (prod ? '0.0.0.0' : '127.0.0.1') }); console.log(`Sunucu hazır: http://localhost:${port}`);
setInterval(() => void db.query('delete from sessions where expires_at < now()').catch(() => {}), 3600_000).unref(); for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => void app.close().then(() => db.close()).then(() => process.exit(0)));
