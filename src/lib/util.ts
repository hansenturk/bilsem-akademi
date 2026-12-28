export const uid = () => (typeof globalThis.crypto?.randomUUID === 'function' ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)));
export const nowIso = () => new Date().toISOString();
/** Yerel takvim günü (YYYY-AA-GG) */
export const dayKey = (d: Date | string = new Date()) => { const x = typeof d === 'string' ? new Date(d) : d; return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
/** Haftanın pazartesi günü */
export const weekKey = (d = new Date()) => dayKey(addDays(d, -((d.getDay() + 6) % 7)));
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const fmtMin = (ms: number) => { const m = Math.round(ms / 60000); if (!m && ms > 0) return '1 dk’dan az'; return m < 60 ? `${m} dk` : `${Math.floor(m / 60)} sa ${m % 60} dk`; };
export const fmtClock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export const fmtDate = (s: string) => new Date(s).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
