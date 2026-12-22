import { useSyncExternalStore } from 'react';
import { TABLES, type TableName, type Tables } from './schema.ts';

/** Depo sözleşmesi: arayüz yalnızca bu katmanla konuşur. Demo modunda localStorage, sunucu modunda ek olarak gönderim kuyruğu kullanılır. */
const PREFIX = 'ba:v1:';
const mem = new Map<string, string>();
/** localStorage kapalıysa (gizli mod, gömülü çerçeve) bellek içi çalışır */
export const disk = {
  persistent: true,
  get(k: string): string | null { try { return localStorage.getItem(PREFIX + k); } catch { this.persistent = false; return mem.get(k) ?? null; } },
  set(k: string, v: string) { try { localStorage.setItem(PREFIX + k, v); } catch { this.persistent = false; mem.set(k, v); } },
  del(k: string) { try { localStorage.removeItem(PREFIX + k); } catch { mem.delete(k); } },
};
type Listener = () => void;
export type Op = { op: 'upsert' | 'delete'; table: TableName; row: { id: string } };

class Store {
  private data = {} as { [K in TableName]: Map<string, Tables[K]> };
  private snap: Partial<Record<TableName, unknown[]>> = {};
  private ls = new Set<Listener>();
  onOp: ((op: Op) => void) | null = null;
  constructor() { this.reload(); if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key?.startsWith(PREFIX)) { this.reload(); this.emit(); } }); }
  reload() { for (const t of TABLES) { let rows: { id: string }[] = []; try { rows = JSON.parse(disk.get(t) ?? '[]'); } catch { rows = []; } (this.data as Record<string, unknown>)[t] = new Map(rows.map((r) => [r.id, r])); } this.snap = {}; }
  private emit() { this.ls.forEach((l) => l()); }
  private save(t: TableName) { delete this.snap[t]; disk.set(t, JSON.stringify([...this.data[t].values()])); }
  subscribe = (l: Listener) => { this.ls.add(l); return () => { this.ls.delete(l); }; };
  all<K extends TableName>(t: K): Tables[K][] { return (this.snap[t] ??= [...this.data[t].values()]) as Tables[K][]; }
  get<K extends TableName>(t: K, id: string): Tables[K] | undefined { return this.data[t].get(id) as Tables[K] | undefined; }
  find<K extends TableName>(t: K, f: (r: Tables[K]) => boolean): Tables[K][] { return this.all(t).filter(f); }
  put<K extends TableName>(t: K, ...rows: Tables[K][]) { for (const r of rows) { (this.data[t] as Map<string, Tables[K]>).set(r.id, r); this.onOp?.({ op: 'upsert', table: t, row: r }); } this.save(t); this.emit(); }
  patch<K extends TableName>(t: K, id: string, p: Partial<Tables[K]>) { const r = this.get(t, id); if (r) this.put(t, { ...r, ...p }); }
  del<K extends TableName>(t: K, ...ids: string[]) { for (const id of ids) if (this.data[t].delete(id)) this.onOp?.({ op: 'delete', table: t, row: { id } }); this.save(t); this.emit(); }
  /** Sunucudan gelen anlık görüntü; kuyruğa yazılmaz */
  replaceAll(s: Partial<{ [K in TableName]: Tables[K][] }>) { for (const t of TABLES) { (this.data as Record<string, unknown>)[t] = new Map((s[t] ?? []).map((r) => [r.id, r])); this.save(t); } this.emit(); }
}
export const store = new Store();
export function useTable<K extends TableName>(t: K): Tables[K][] { return useSyncExternalStore(store.subscribe, () => store.all(t), () => store.all(t)); }
