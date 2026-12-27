import { useState } from 'react';
import { Navigate, Route, Routes, useSearchParams } from 'react-router-dom';
import { store, useTable } from '../../data/store.ts';
import { useUser } from '../../lib/auth.tsx';
import { fmtDate, nowIso, uid } from '../../lib/util.ts';
import { backend } from '../../services/backend.ts';
import { Icon } from '../../components/icons.tsx';
import { AvatarView } from '../../components/Mascot.tsx';
import { Confirm, Empty, Field, Head, cx } from '../../components/ui.tsx';
import { Err, useSubmit } from '../public/Auth.tsx';
import { AddStudent } from '../shared/AddStudent.tsx';
import { AdultShell, Note } from '../shared/Adult.tsx';
import { StudentReport } from '../shared/Report.tsx';
import { ExamResultPage } from '../student/Exams.tsx';
import { SettingsPanel } from '../student/Me.tsx';

function useKids() { const me = useUser(); const rel = useTable('parent_student_relations'), U = useTable('users'), P = useTable('student_profiles'); return rel.filter((r) => r.parent_id === me.id).map((r) => ({ user: U.find((u) => u.id === r.student_id)!, profile: P.find((p) => p.id === r.student_id)! })).filter((x) => x.user && x.profile); }
export function ParentApp() { return <AdultShell base="/veli" role="parent" nav={[['', 'Gelişim', 'TrendingUp'], ['cocuklar', 'Çocuklarım', 'Users'], ['hesap', 'Hesap ve ayarlar', 'Settings']]}><Routes><Route index element={<Overview />} /><Route path="cocuklar" element={<Kids />} /><Route path="hesap" element={<Account />} /><Route path="sonuc/:id" element={<ExamResultPage backTo="/veli" />} /><Route path="*" element={<Navigate to="/veli" replace />} /></Routes></AdultShell>; }
function Overview() {
  const kids = useKids(); const [sp, setSp] = useSearchParams(); const [add, setAdd] = useState(false); const id = kids.find((k) => k.user.id === sp.get('cocuk'))?.user.id ?? kids[0]?.user.id;
  const modal = add && <AddStudent key="yeni" onClose={() => setAdd(false)} />; // ilk çocuk eklenince sayfa değişse de pencere açık kalır
  if (!id) return <>{modal}<Empty title="Önce çocuğun için bir hesap aç" text="Görünen ad, kullanıcı adı ve rakam şifre yeterli. Çocuktan e-posta istenmez."><button className="btn-main" onClick={() => setAdd(true)}>Çocuk hesabı aç</button></Empty></>;
  return <>{modal}{kids.length > 1 && <div className="noprint flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Çocuk seç">{kids.map((k) => <button key={k.user.id} role="tab" aria-selected={k.user.id === id} onClick={() => setSp({ cocuk: k.user.id })} className={cx('flex items-center gap-2 rounded-2xl pr-4 p-1.5 font-medium border-2', k.user.id === id ? 'bg-navy text-white border-navy' : 'bg-white border-line')}><AvatarView a={k.profile.avatar} className="size-10" />{k.user.display_name}</button>)}</div>}<StudentReport key={id} id={id} examBase="/veli" print /></>;
}
function Kids() {
  const kids = useKids(); const [add, setAdd] = useState(false); return <div><Head title="Çocuklarım" text="Her çocuk yalnızca kendi gelişimiyle değerlendirilir."><button className="btn-main" onClick={() => setAdd(true)}><Icon n="Plus" size={20} />Çocuk ekle</button></Head><div className="grid lg:grid-cols-2 gap-5">{kids.map((k) => <Kid key={k.user.id} id={k.user.id} />)}</div>{!kids.length && <p className="text-mute">Henüz bağlı bir çocuk hesabı yok.</p>}{add && <AddStudent onClose={() => setAdd(false)} />}</div>;
}
function Kid({ id }: { id: string }) {
  const me = useUser(); const u = useTable('users').find((x) => x.id === id)!, p = useTable('student_profiles').find((x) => x.id === id)!; const cs = useTable('classroom_students').filter((x) => x.student_id === id), C = useTable('classrooms'); const cons = useTable('consent_records').filter((c) => c.student_id === id).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]; const [code, setCode] = useState(''); const [pin, setPin] = useState(''); const [ok, setOk] = useState(''); const [del, setDel] = useState(false); const { err, run, busy } = useSubmit();
  return <section className="panel p-5"><div className="flex items-center gap-3"><AvatarView a={p.avatar} className="size-14" /><div><h2 className="text-xl">{u.display_name}</h2><p className="text-sm text-mute">{p.grade}. sınıf, kullanıcı adı: {u.username}</p></div></div>
    <div className="mt-5"><Field label={`Günlük hedef: ${p.daily_goal_min} dakika`}><input type="range" min={5} max={60} step={5} value={p.daily_goal_min} onChange={(e) => store.patch('student_profiles', id, { daily_goal_min: +e.target.value })} className="w-full accent-navy h-8" /></Field></div>
    <div className="mt-3"><span className="label">Sınıfları</span><p>{cs.map((x) => C.find((c) => c.id === x.classroom_id)?.name).filter(Boolean).join(', ') || 'Bir sınıfa bağlı değil'}</p><form className="flex gap-2 mt-2" onSubmit={(e) => { e.preventDefault(); setOk(''); void run(async () => { await backend.joinClass(me, code, id); setCode(''); setOk('Sınıfa eklendi.'); }); }}><input className="field" placeholder="Öğretmenin verdiği sınıf kodu" aria-label="Sınıf kodu" value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn-soft shrink-0" disabled={busy || !code}>Katıl</button></form></div>
    <form className="mt-4" onSubmit={(e) => { e.preventDefault(); setOk(''); void run(async () => { await backend.setSecret(me, id, pin); setPin(''); setOk('Yeni şifre kaydedildi.'); }); }}><span className="label">Yeni rakam şifre</span><div className="flex gap-2"><input className="field" inputMode="numeric" aria-label="Yeni rakam şifre" value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="off" /><button className="btn-soft shrink-0" disabled={busy || !pin}>Kaydet</button></div></form><div className="mt-3" role="status"><Err t={err} />{ok && <p className="text-[#15803D] font-medium">{ok}</p>}</div>
    <div className="mt-4 pt-4 border-t-2 border-line text-sm">{cons && <p className="text-mute">Veli onayı {fmtDate(cons.created_at)} günü verildi (metin sürümü {cons.version}).</p>}<button className="mt-2 underline text-[#B91C1C] min-h-11" onClick={() => setDel(true)}>Onayı geri çek ve bütün verileri sil</button></div>{del && <Confirm title={`${u.display_name} hesabı silinsin mi?`} text="Hesap, çalışma geçmişi, sınavlar ve çizimler kalıcı olarak silinir. Bu işlem geri alınamaz." yes="Kalıcı olarak sil" onYes={() => void run(() => backend.deleteStudent(me, id))} onClose={() => setDel(false)} />}</section>;
}
function Account() {
  const me = useUser(); const reqs = useTable('deletion_requests').filter((d) => d.requester_id === me.id && !d.student_id); const [ask, setAsk] = useState(false);
  return <div className="space-y-6"><Head title="Hesap ve ayarlar" /><SettingsPanel /><section className="panel p-5"><h2 className="text-xl">Hesabımı sil</h2>{reqs.length ? <p className="mt-1">Silme talebin {fmtDate(reqs[0].created_at)} günü alındı. {reqs[0].status === 'bekliyor' ? 'Yönetici inceliyor.' : 'Tamamlandı.'}</p> : <><p className="text-mute mt-1">Kendi hesabın ve bağlı kayıtların için silme talebi oluşturursun.</p><button className="btn-soft mt-3" onClick={() => setAsk(true)}>Silme talebi oluştur</button></>}{ask && <Confirm title="Silme talebi oluşturulsun mu?" text="Talep yöneticiye iletilir. Çocuk hesaplarını Çocuklarım sayfasından hemen silebilirsin." yes="Talep oluştur" onYes={() => store.put('deletion_requests', { id: uid(), requester_id: me.id, student_id: null, status: 'bekliyor', created_at: nowIso() })} onClose={() => setAsk(false)} />}</section></div>;
}
