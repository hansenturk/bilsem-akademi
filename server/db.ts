import { readFileSync } from 'node:fs';
import { CATEGORIES } from '../src/config/categories.ts';
import { BADGES } from '../src/domain/rewards.ts';
import { TEMPLATES } from '../src/engine/index.ts';
import { CHAPTERS, STAGES } from '../src/services/curriculum.ts';
export type Row = Record<string, unknown>;
export interface Q { query<T = Row>(sql: string, args?: unknown[]): Promise<{ rows: T[] }> }
export interface Db extends Q { tx<T>(f: (q: Q) => Promise<T>): Promise<T>; exec(sql: string): Promise<unknown>; close(): Promise<void> }
/** DATABASE_URL varsa PostgreSQL, yoksa yerel klasörde (ya da bellekte) PGlite */
export async function openDb(url?: string, dir?: string): Promise<Db> {
  if (url) {
    const { default: pg } = await import('pg'); const pool = new pg.Pool({ connectionString: url, max: 10 });
    return { query: (s, a) => pool.query(s, a) as never, exec: (s) => pool.query(s), close: () => pool.end(), async tx(f) { const c = await pool.connect(); try { await c.query('begin'); const r = await f({ query: (s, a) => c.query(s, a) as never }); await c.query('commit'); return r; } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); } } };
  }
  const { PGlite } = await import('@electric-sql/pglite'); const db = new PGlite(dir); await db.waitReady;
  return { query: (s, a) => db.query(s, a) as never, exec: (s) => db.exec(s), close: () => db.close(), tx: (f) => db.transaction((t) => f({ query: (s, a) => t.query(s, a) as never })) as never };
}
export async function migrate(db: Db, schema = readFileSync('db/schema.sql', 'utf8')) {
  await db.exec(schema);
  await db.tx(async (q) => {
    for (const [i, c] of CATEGORIES.entries()) await q.query('insert into categories (id, name, sort) values ($1,$2,$3) on conflict (id) do nothing', [c.id, c.name, i]);
    for (const t of TEMPLATES) { await q.query('insert into skills (id, category_id, name, grades) values ($1,$2,$3,$4) on conflict (id) do update set name = excluded.name, grades = excluded.grades', [t.id, t.category, t.name, t.grades]); await q.query('insert into question_templates (id, type, exam_ready) values ($1,$2,$3) on conflict (id) do update set type = excluded.type, exam_ready = excluded.exam_ready', [t.id, t.type, !t.open && !t.noExam]); }
    for (const c of CATEGORIES) for (let ch = 0; ch < CHAPTERS; ch++) for (const [i, s] of STAGES.entries()) await q.query('insert into learning_modules (id, category_id, chapter, stage, name) values ($1,$2,$3,$4,$5) on conflict do nothing', [`${c.id}-${ch}-${s.id}`, c.id, ch, i, s.name]);
    for (const b of BADGES) await q.query('insert into achievements (id, name, description, goal) values ($1,$2,$3,$4) on conflict (id) do update set name = excluded.name, description = excluded.description, goal = excluded.goal', [b.id, b.name, b.desc, b.goal]);
  });
}
/** İsteği düşük yetkili rolle ve kullanıcının kimliğiyle çalıştırır; erişimi veritabanı politikaları belirler. */
export const asUser = <T>(db: Db, userId: string, f: (q: Q) => Promise<T>) => db.tx(async (q) => { await q.query("select set_config('app.user_id', $1, true)", [userId]); await q.query('set local role app_user'); return f(q); });
