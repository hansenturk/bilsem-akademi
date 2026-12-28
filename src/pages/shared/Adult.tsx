import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { CATEGORIES } from '../../config/categories.ts';
import { store, useTable } from '../../data/store.ts';
import type { Role } from '../../data/schema.ts';
import { toCsv } from '../../domain/report.ts';
import { useAuth, useUser } from '../../lib/auth.tsx';
import { nowIso, uid } from '../../lib/util.ts';
import { backend } from '../../services/backend.ts';
import { Icon } from '../../components/icons.tsx';
import { Logo, Modal, cx } from '../../components/ui.tsx';
import { Offline, StorageWarning } from '../student/Shell.tsx';
declare const __SINGLE__: boolean;
export const logAct = (actor: string, action: string, detail = '', student: string | null = null) => store.put('activity_logs', { id: uid(), actor_id: actor, student_id: student, action, detail, created_at: nowIso() });
export function AdultShell({ base, nav, role, children }: { base: string; nav: [string, string, string][]; role: Role; children: ReactNode }) {
  const me = useUser(); const { setUser } = useAuth(); const go = useNavigate(); const ann = useTable('announcements').find((a) => a.active && ['herkes', role].includes(a.audience));
  return <div className="min-h-dvh"><header className="noprint bg-navy text-white"><div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3 flex items-center gap-4"><Logo light /><span className="ml-auto text-sm hidden sm:inline text-[#D6E0FA]">{me.display_name}</span><button className="btn text-white hover:bg-white/10 !px-3 text-base ml-auto sm:ml-0" onClick={async () => { await backend.logout(); setUser(null); go('/'); }}><Icon n="LogOut" size={20} /><span className="hidden sm:inline">Çıkış</span></button></div><nav className="max-w-7xl mx-auto px-2 sm:px-4 flex overflow-x-auto" aria-label="Panel menüsü">{nav.map(([p, t, ic]) => <NavLink key={p} end={!p} to={p ? `${base}/${p}` : base} className={({ isActive }) => cx('flex items-center gap-2 px-3 min-h-12 whitespace-nowrap font-medium border-b-4', isActive ? 'border-sun text-white' : 'border-transparent text-[#D6E0FA] hover:text-white')}><Icon n={ic} size={19} />{t}</NavLink>)}</nav></header><Offline /><StorageWarning />
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7">{ann && <p className="noprint mb-5 rounded-2xl bg-[#DBEAFE] px-4 py-2.5 text-sm"><strong className="text-navy">{ann.title}.</strong> {ann.body}</p>}{children}</main></div>;
}
export function PrintBtn({ label = 'Yazdır ya da PDF kaydet' }: { label?: string }) { const [m, setM] = useState(false); return <><button className="btn-main" onClick={() => (__SINGLE__ ? setM(true) : window.print())}><Icon n="Printer" size={20} />{label}</button>{m && <Modal title="Yazdırma" onClose={() => setM(false)}><p>Bu önizleme sayfasında yazdırma kapalı. Kurulu sürümde bu düğme tarayıcının yazdırma penceresini açar; oradan PDF olarak kaydedebilirsin.</p></Modal>}</>; }
export function CsvBtn({ name, rows, label = 'CSV indir' }: { name: string; rows: () => (string | number)[][]; label?: string }) {
  const [t, setT] = useState(''); const run = () => { const c = toCsv(rows()); if (__SINGLE__) { setT(c); return; } const u = URL.createObjectURL(new Blob([c], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = u; a.download = `${name}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); };
  return <><button className="btn-soft" onClick={run}><Icon n="Download" size={20} />{label}</button>{t && <Modal title="Rapor verisi" onClose={() => setT('')}><p className="mb-2">Önizlemede dosya indirme kapalı. Metni seçip kopyalayabilirsin.</p><textarea className="field h-64 font-mono text-sm" readOnly value={t} onFocus={(e) => e.target.select()} /></Modal>}</>;
}
export function CatSelect({ value, onChange, all }: { value: string; onChange: (v: string) => void; all?: string }) { return <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>{all && <option value="">{all}</option>}{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>; }
export function Note({ children }: { children: ReactNode }) { return <p className="rounded-2xl bg-[#FEF3C7] px-4 py-3 text-navy">{children}</p>; }
