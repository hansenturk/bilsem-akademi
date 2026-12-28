import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CATEGORIES, categoryOf } from '../../config/categories.ts';
import { store, useTable } from '../../data/store.ts';
import { MEMORY, nextRound } from '../../domain/adaptive.ts';
import { bank } from '../../engine/bank.ts';
import { disabledTemplates, templateOf, templatesFor } from '../../engine/index.ts';
import { useStudent } from '../../lib/student.ts';
import { uid } from '../../lib/util.ts';
import { finishSession } from '../../services/progress.ts';
import { Icon } from '../../components/icons.tsx';
import { Player, type PlayerResult } from '../../components/Player.tsx';
import { Empty, Head, cx } from '../../components/ui.tsx';
import { Closed, Result, skillName } from './Modules.tsx';
import { calis } from './Home.tsx';

const ROUND = 10;
/** Serbest çalışma ve soru bankası sınırsızdır: tur bitince yeni sorular kendiliğinden gelir, öğrenci istediğinde bitirir. Ödevde öğretmenin verdiği soru sayısı geçerlidir. */
export function Practice() { const [sp] = useSearchParams(); const [n, setN] = useState(0); return <PracticeRun key={`${sp}|${n}`} sp={sp} again={() => setN(n + 1)} />; }
function PracticeRun({ sp, again }: { sp: URLSearchParams; again: () => void }) {
  const s = useStudent(); const nav = useNavigate(); const hw = store.get('assignments', sp.get('odev') ?? ''); const one = sp.get('soru'); const skill = sp.get('beceri') ?? hw?.skill_id ?? undefined, cat = sp.get('kat') ?? hw?.category_id ?? (skill ? templateOf(skill)?.category : undefined);
  const make = (count: number, seed: string, prev: string[]) => { const seen = [...s.attempts.map((a) => a.question_id), ...prev].slice(-MEMORY); const out = nextRound({ grade: s.grade, category: skill ? undefined : cat, skill, count, mastery: s.mastery, seed, level: hw?.level, allowed: skill || cat ? undefined : s.allowed }, seen); const done = new Set([...s.attempts.map((a) => a.question_id), ...prev]); const extra = !skill && cat ? store.find('questions', (q) => q.status === 'yayinda' && q.grade === s.grade && q.category_id === cat && !done.has(q.id))[0] : undefined; if (extra && out.length > 1) out[out.length - 1] = extra.id; return out; };
  const [st, setSt] = useState(() => { const sid = uid(); return { sid, ids: one ? [one] : make(Math.max(1, Math.min(60, hw?.question_count ?? (Number(sp.get('n')) || ROUND))), sid, []) }; }); const sum = useRef({ total: 0, correct: 0, ms: 0 }); const sids = useRef<string[]>([]); const [r, setR] = useState<PlayerResult | null>(null);
  const back = () => nav(one ? '/ogrenci/soru-bankasi' : '/ogrenci'); if (!hw && cat && !s.allowed.includes(cat)) return <div className="p-6 pt-16"><Closed name={categoryOf(cat)?.world ?? 'Bu dünya'} /></div>;
  if (!st.ids.length) return <div className="p-6 pt-16 max-w-lg mx-auto"><Empty title="Bu beceri senin sınıfında yok" text="Haritadan sana uygun bir dünya seç."><Link className="btn-main" to="/ogrenci/moduller">Haritaya git</Link></Empty></div>;
  const title = hw?.title ?? (skill ? skillName(skill) : cat ? categoryOf(cat).name : 'Karışık çalışma');
  /** Her tur ayrı bir çalışma olarak kaydedilir; sekme kapansa bile biten turların yıldızları kalır. */
  const save = (x: PlayerResult) => { finishSession({ id: st.sid, student_id: s.id, kind: hw ? 'assignment' : 'practice', category_id: cat ?? null, game_id: null, assignment_id: hw?.id ?? null, ...x }); sids.current.push(st.sid); const t = sum.current; sum.current = { total: t.total + x.total, correct: t.correct + x.correct, ms: t.ms + x.ms }; };
  /** Sekme kapansa da çözülenler sayılsın. Ödev ancak bitince teslim sayılır, bu yüzden ara kayda ödev yazılmaz. */
  const progress = (x: PlayerResult) => finishSession({ id: st.sid, student_id: s.id, kind: 'practice', category_id: cat ?? null, game_id: null, assignment_id: null, ...x });
  const onward = hw ? () => nav(calis({ kat: cat }), { replace: true }) : one ? () => nav(calis({ kat: cat }), { replace: true }) : again;
  if (r) return <Result r={r} title={title} sessionIds={sids.current} onNext={onward} nextLabel="Çalışmaya devam et" onHome={back} />;
  return <Player ids={st.ids} title={title} category={cat} context={hw ? 'assignment' : 'practice'} studentId={s.id} sessionId={st.sid} onProgress={progress} onExit={back} onRound={hw ? undefined : (x) => { save(x); const sid = uid(); setSt({ sid, ids: [...st.ids, ...make(ROUND, sid, st.ids)] }); }} onFinish={(x) => { if (x.total) save(x); setR(sum.current); }} />;
}
const TYPE_TR: Record<string, string> = { single: 'Tek seçim', multi: 'Çoklu seçim', drag: 'Sürükle bırak', order: 'Sıralama', match: 'Eşleştirme', rotate: 'Döndürme', jigsaw: 'Yapboz', hotspot: 'Nokta bulma', grid: 'Izgara', cards: 'Hafıza kartı', color: 'Renk seçme', draw: 'Çizim', rhythm: 'Ritim', maze: 'Labirent', cups: 'Hareketli soru' }; export { TYPE_TR };
export function Bank() {
  const s = useStudent(); const all = useMemo(() => bank(s.grade), [s.grade]); const extra = useTable('questions').filter((q) => q.status === 'yayinda' && q.grade === s.grade); const [cat, setCat] = useState(s.allowed[0]); const [lv, setLv] = useState(0); const [ty, setTy] = useState(''); const solved = new Map(s.attempts.map((a) => [a.question_id, a.correct])); const rows = [...extra.map((q) => ({ id: q.id, category: q.category_id, skill: q.content.skill ?? '', type: q.type, level: q.level, name: 'Akademi sorusu' })), ...all.filter((q) => !disabledTemplates.has(q.templateId)).map((q) => ({ id: q.id, category: q.category, skill: q.skill, type: q.type, level: q.level, name: skillName(q.skill) }))]; const xs = rows.filter((q) => q.category === cat && (!lv || (lv === 1 ? q.level <= 3 : lv === 2 ? q.level > 3 && q.level < 7 : q.level >= 7)) && (!ty || q.type === ty));
  return <div><Head title="Soru bankası" text={`${s.grade}. sınıf için ${rows.length} hazır soru. Birini seç, çözdükçe benzer yeni sorular gelmeye devam eder.`} />
    <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4" role="radiogroup" aria-label="Kategori">{CATEGORIES.filter((c) => s.allowed.includes(c.id)).map((c) => <button key={c.id} role="radio" aria-checked={cat === c.id} onClick={() => setCat(c.id)} className={cx('btn shrink-0 !px-4 text-base', cat === c.id ? 'text-white' : 'bg-white border-2 border-line')} style={cat === c.id ? { background: c.ink } : undefined}><Icon n={c.icon} size={19} />{c.name}</button>)}</div>
    <div className="flex flex-wrap gap-3 my-4"><label className="text-sm">Zorluk<select className="field mt-1" value={lv} onChange={(e) => setLv(+e.target.value)}><option value={0}>Hepsi</option><option value={1}>Kolay</option><option value={2}>Orta</option><option value={3}>Zor</option></select></label><label className="text-sm">Soru türü<select className="field mt-1" value={ty} onChange={(e) => setTy(e.target.value)}><option value="">Hepsi</option>{[...new Set(rows.filter((q) => q.category === cat).map((q) => q.type))].map((t) => <option key={t} value={t}>{TYPE_TR[t]}</option>)}</select></label></div>
    {xs.length ? <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{xs.map((q) => <li key={q.id}><Link to={calis({ soru: q.id, kat: q.category })} className="flex items-center gap-3 bg-white rounded-2xl border-2 border-line p-3 hover:border-brand h-full"><span className="size-10 grid place-items-center rounded-full shrink-0" style={{ background: categoryOf(q.category).soft, color: categoryOf(q.category).ink }}>{solved.has(q.id) ? <Icon n={solved.get(q.id) ? 'Check' : 'Repeat'} size={20} /> : <Icon n="Play" size={18} fill="currentColor" />}</span><span className="flex-1 min-w-0"><span className="block font-medium text-navy leading-tight">{q.name}</span><span className="text-sm text-mute">{TYPE_TR[q.type]}, zorluk {q.level}{solved.has(q.id) && (solved.get(q.id) ? ', çözüldü' : ', tekrar et')}</span></span></Link></li>)}</ul> : <Empty title="Bu filtreyle soru yok" text="Zorluk ya da soru türünü değiştir." />}
    <p className="mt-6 text-sm text-mute">{templatesFor(s.grade, cat).length} beceri bu dünyada çalışılabilir.</p></div>;
}
