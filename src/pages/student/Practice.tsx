import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CATEGORIES, categoryOf } from '../../config/categories.ts';
import { store, useTable } from '../../data/store.ts';
import { pickQuestions } from '../../domain/adaptive.ts';
import { bank } from '../../engine/bank.ts';
import { disabledTemplates, templateOf, templatesFor } from '../../engine/index.ts';
import { useStudent } from '../../lib/student.ts';
import { uid } from '../../lib/util.ts';
import { finishSession, remainingToday } from '../../services/progress.ts';
import { Icon } from '../../components/icons.tsx';
import { Player, type PlayerResult } from '../../components/Player.tsx';
import { Empty, Head, cx } from '../../components/ui.tsx';
import { LimitReached, Locked, Result, skillName } from './Modules.tsx';
import { calis } from './Home.tsx';

/** Serbest çalışma, tek soru ve ödev oturumları */
export function Practice() {
  const [sp] = useSearchParams(); const s = useStudent(); const nav = useNavigate(); const [run, setRun] = useState(uid); const [r, setR] = useState<PlayerResult | null>(null); const hw = store.get('assignments', sp.get('odev') ?? ''); const skill = sp.get('beceri') ?? hw?.skill_id ?? undefined, cat = sp.get('kat') ?? hw?.category_id ?? (skill ? templateOf(skill)?.category : undefined), one = sp.get('soru'); const key = sp.toString();
  const ids = useMemo(() => { if (one) return [one]; const n = Math.max(1, Math.min(20, hw?.question_count ?? (Number(sp.get('n')) || 8))); const out = pickQuestions({ grade: s.grade, category: skill ? undefined : cat, skill, count: Number.isFinite(remainingToday(s.id)) ? Math.min(n, remainingToday(s.id)) : n, mastery: s.mastery, seed: run, level: hw?.level }); const done = new Set(s.attempts.map((a) => a.question_id)); const extra = !skill && cat ? store.find('questions', (q) => q.status === 'yayinda' && q.grade === s.grade && q.category_id === cat && !done.has(q.id))[0] : undefined; if (extra && out.length > 1) out[out.length - 1] = extra.id; return out; }, [run, key]); // eslint-disable-line
  const back = () => (sp.get('soru') ? nav('/ogrenci/soru-bankasi') : nav('/ogrenci')); if (!hw && cat && !s.allowed.includes(cat)) return <div className="p-6 pt-16"><Locked name={categoryOf(cat).world} /></div>; if (!r && remainingToday(s.id) <= 0) return <LimitReached />;
  if (!ids.length) return <div className="p-6 pt-16 max-w-lg mx-auto"><Empty title="Bu beceri senin sınıfında yok" text="Haritadan sana uygun bir dünya seç."><Link className="btn-main" to="/ogrenci/moduller">Haritaya git</Link></Empty></div>;
  const title = hw?.title ?? (skill ? skillName(skill) : cat ? categoryOf(cat).name : 'Karışık çalışma'); const again = () => { setR(null); setRun(uid()); if (one) back(); };
  if (r) return <Result r={r} title={title} sessionId={run} onAgain={again} onHome={back} />;
  return <Player key={run + key} ids={ids} title={title} category={cat} context={hw ? 'assignment' : 'practice'} studentId={s.id} sessionId={run} onExit={back} onFinish={(x) => { finishSession({ id: run, student_id: s.id, kind: hw ? 'assignment' : 'practice', category_id: cat ?? null, game_id: null, assignment_id: hw?.id ?? null, ...x }); setR(x); }} />;
}
const TYPE_TR: Record<string, string> = { single: 'Tek seçim', multi: 'Çoklu seçim', drag: 'Sürükle bırak', order: 'Sıralama', match: 'Eşleştirme', rotate: 'Döndürme', jigsaw: 'Yapboz', hotspot: 'Nokta bulma', grid: 'Izgara', cards: 'Hafıza kartı', color: 'Renk seçme', draw: 'Çizim', rhythm: 'Ritim', maze: 'Labirent', cups: 'Hareketli soru' }; export { TYPE_TR };
export function Bank() {
  const s = useStudent(); const all = useMemo(() => bank(s.grade), [s.grade]); const extra = useTable('questions').filter((q) => q.status === 'yayinda' && q.grade === s.grade); const [cat, setCat] = useState(s.allowed[0]); const [lv, setLv] = useState(0); const [ty, setTy] = useState(''); const solved = new Map(s.attempts.map((a) => [a.question_id, a.correct])); const rows = [...extra.map((q) => ({ id: q.id, category: q.category_id, skill: q.content.skill ?? '', type: q.type, level: q.level, name: 'Akademi sorusu' })), ...all.filter((q) => !disabledTemplates.has(q.templateId)).map((q) => ({ id: q.id, category: q.category, skill: q.skill, type: q.type, level: q.level, name: skillName(q.skill) }))]; const xs = rows.filter((q) => q.category === cat && (!lv || (lv === 1 ? q.level <= 3 : lv === 2 ? q.level > 3 && q.level < 7 : q.level >= 7)) && (!ty || q.type === ty));
  return <div><Head title="Soru bankası" text={`${s.grade}. sınıf için ${rows.length} hazır soru. Çalışmalarda bunların dışında sürekli yeni sorular da üretilir.`} />
    <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4" role="radiogroup" aria-label="Kategori">{CATEGORIES.map((c) => <button key={c.id} role="radio" aria-checked={cat === c.id} onClick={() => setCat(c.id)} className={cx('btn shrink-0 !px-4 text-base', cat === c.id ? 'text-white' : 'bg-white border-2 border-line')} style={cat === c.id ? { background: c.ink } : undefined}><Icon n={s.allowed.includes(c.id) ? c.icon : 'Lock'} size={19} />{c.name}</button>)}</div>
    <div className="flex flex-wrap gap-3 my-4"><label className="text-sm">Zorluk<select className="field mt-1" value={lv} onChange={(e) => setLv(+e.target.value)}><option value={0}>Hepsi</option><option value={1}>Kolay</option><option value={2}>Orta</option><option value={3}>Zor</option></select></label><label className="text-sm">Soru türü<select className="field mt-1" value={ty} onChange={(e) => setTy(e.target.value)}><option value="">Hepsi</option>{[...new Set(rows.filter((q) => q.category === cat).map((q) => q.type))].map((t) => <option key={t} value={t}>{TYPE_TR[t]}</option>)}</select></label></div>
    {!s.allowed.includes(cat) ? <Locked name={categoryOf(cat).world} /> : xs.length ? <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{xs.map((q) => <li key={q.id}><Link to={calis({ soru: q.id, kat: q.category })} className="flex items-center gap-3 bg-white rounded-2xl border-2 border-line p-3 hover:border-brand h-full"><span className="size-10 grid place-items-center rounded-full shrink-0" style={{ background: categoryOf(q.category).soft, color: categoryOf(q.category).ink }}>{solved.has(q.id) ? <Icon n={solved.get(q.id) ? 'Check' : 'Repeat'} size={20} /> : <Icon n="Play" size={18} fill="currentColor" />}</span><span className="flex-1 min-w-0"><span className="block font-medium text-navy leading-tight">{q.name}</span><span className="text-sm text-mute">{TYPE_TR[q.type]}, zorluk {q.level}{solved.has(q.id) && (solved.get(q.id) ? ', çözüldü' : ', tekrar et')}</span></span></Link></li>)}</ul> : <Empty title="Bu filtreyle soru yok" text="Zorluk ya da soru türünü değiştir." />}
    <p className="mt-6 text-sm text-mute">{templatesFor(s.grade, cat).length} beceri bu dünyada çalışılabilir.</p></div>;
}
