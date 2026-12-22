import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { categoryOf } from '../config/categories.ts';
import { FREE_GAMES } from '../config/plans.ts';
import { pickQuestions } from '../domain/adaptive.ts';
import { templateOf } from '../engine/index.ts';
import { Icon } from '../components/icons.tsx';
import { Mascot } from '../components/Mascot.tsx';
import { Player } from '../components/Player.tsx';
import { Burst, Head, Stars, cx } from '../components/ui.tsx';
import { sfx } from '../lib/audio.ts';
import { useSetting } from '../lib/brand.ts';
import { useStudent } from '../lib/student.ts';
import { uid } from '../lib/util.ts';
import { finishSession, remainingToday } from '../services/progress.ts';
import { LimitReached, Locked } from '../pages/student/Modules.tsx';
import { GAMES, STAGES_PER_GAME, difficulty, type GameDef } from './catalog.ts';
import { Balance } from './ui/Balance.tsx'; import { Blocks } from './ui/Blocks.tsx'; import { ColorSort } from './ui/ColorSort.tsx'; import { Hanoi } from './ui/Hanoi.tsx'; import { Maze } from './ui/Maze.tsx'; import { Memory } from './ui/Memory.tsx'; import { Rhythm } from './ui/Rhythm.tsx'; import { Rotate } from './ui/Rotate.tsx'; import { Sudoku } from './ui/Sudoku.tsx'; import { Tangram } from './ui/Tangram.tsx';
import type { GameProps } from './ui/types.ts';
const UI: Record<string, ComponentType<GameProps>> = { hafiza: Memory, tangram: Tangram, sudoku: Sudoku, labirent: Maze, renk: ColorSort, blok: Blocks, dondur: Rotate, ritim: Rhythm, hanoi: Hanoi, denge: Balance };
const useOpen = () => { const off = useSetting<string[]>('games_off', []); const s = useStudent(); return { list: GAMES.filter((g) => !off.includes(g.id)), ok: (id: string) => s.plan !== 'ucretsiz' || FREE_GAMES.includes(id), s }; };
export function GamesPage() {
  const { list, ok, s } = useOpen();
  return <div><Head title="Zekâ oyunları" text="Süre yarışı yok. Düşün, dene, yeniden dene." /><ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{list.map((g) => { const c = categoryOf(g.category), best = Math.max(0, ...s.sessions.filter((x) => x.game_id === g.id).map((x) => x.stars)); return <li key={g.id}><Link to={`/ogrenci/oyunlar/${g.id}`} className="flex gap-4 items-center h-full rounded-3xl p-4 border-2 border-transparent hover:border-navy/30" style={{ background: c.soft }}><span className="grid place-items-center size-18 rounded-[1.4rem] text-white shrink-0" style={{ background: c.ink }}><Icon n={ok(g.id) ? g.icon : 'Lock'} size={34} /></span><span className="min-w-0"><span className="block font-display font-semibold text-lg text-navy leading-tight">{g.name}</span><span className="block text-sm mt-0.5 mb-1.5">{g.how}</span>{ok(g.id) ? <Stars n={best} size={18} /> : <span className="text-sm font-medium">Premium üyelikte</span>}</span></Link></li>; })}</ul></div>;
}
export function GamePlay() { const { id } = useParams(); const { list, ok } = useOpen(); const g = list.find((x) => x.id === id); if (!g) return <Navigate to="/ogrenci/oyunlar" replace />; if (!ok(g.id)) return <div className="p-6 pt-16"><Locked name={g.name} /></div>; return <Run key={g.id} g={g} />; }
function Run({ g }: { g: GameDef }) {
  const s = useStudent(), nav = useNavigate(), c = categoryOf(g.category); const wins = s.sessions.filter((x) => x.game_id === g.id && x.stars >= 2).length; const [stage, setStage] = useState(() => Math.min(STAGES_PER_GAME, 1 + wins)); const [seed, setSeed] = useState(uid); const [done, setDone] = useState<{ stars: number; note: string } | null>(null); const t0 = useRef(Date.now()); const d = difficulty(s.grade, stage); const home = () => nav('/ogrenci/oyunlar'); useEffect(() => { t0.current = Date.now(); setDone(null); }, [seed, stage]); const [round, setRound] = useState(false);
  const save = (stars: number, note: string, total = 3, correct = stars, ms = Date.now() - t0.current) => { finishSession({ student_id: s.id, kind: 'game', category_id: g.category, game_id: g.id, assignment_id: null, total, correct, stars, ms }); sfx.win(); setDone({ stars, note }); };
  const ids = useMemo(() => { if (!g.skills) return []; const ok = g.skills.filter((k) => templateOf(k)?.grades.includes(s.grade)); return Array.from({ length: 5 }, (_, i) => pickQuestions({ grade: s.grade, skill: ok[i % ok.length], count: 1, mastery: [], seed: `${seed}${i}`, level: Math.min(10, stage * 2) })[0]); }, [g, seed, stage, s.grade]); const Game = UI[g.id];
  if (g.skills && !done && remainingToday(s.id) < 5 && !round) return <LimitReached />;
  if (g.skills && round && !done) return <Player key={seed + stage} ids={ids} title={g.name} category={g.category} context="game" studentId={s.id} sessionId={seed} onExit={() => setRound(false)} onFinish={(r) => { save(r.correct / r.total >= 0.9 ? 3 : r.correct / r.total >= 0.6 ? 2 : 1, `${r.total} turun ${r.correct} tanesini kendi başına çözdün.`, r.total, r.correct, r.ms); setRound(false); }} />;
  const again = (n = stage) => { setStage(n); setSeed(uid()); setDone(null); if (g.skills) setRound(true); };
  return <div className="min-h-dvh flex flex-col" style={{ background: c.soft }}><Burst on={!!done} /><header className="bg-white border-b-2 border-line"><div className="max-w-5xl mx-auto px-3 sm:px-5 py-2.5 flex items-center gap-3"><button className="size-11 grid place-items-center rounded-xl hover:bg-navy/5" onClick={home} aria-label="Oyundan çık"><Icon n="X" /></button><h1 className="text-xl flex-1 min-w-0 truncate">{g.name}</h1><button className="btn-ghost !px-3" onClick={() => again()} aria-label="Yeniden başlat"><Icon n="Repeat" size={20} /><span className="hidden sm:inline">Yeniden başlat</span></button></div></header>
    <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-5"><div className="flex flex-wrap justify-center gap-2 mb-3" role="radiogroup" aria-label="Aşama">{Array.from({ length: STAGES_PER_GAME }, (_, i) => i + 1).map((n) => <button key={n} role="radio" aria-checked={n === stage} aria-label={`${n}. aşama`} onClick={() => { setStage(n); setSeed(uid()); }} className={cx('size-11 rounded-full font-display font-semibold border-2', n === stage ? 'text-white border-transparent' : 'bg-white border-line')} style={n === stage ? { background: c.ink } : undefined}>{n}</button>)}</div><p className="text-center font-medium text-navy max-w-xl mx-auto mb-5">{g.how}</p>
      {done ? <div className="panel max-w-md mx-auto p-7 text-center a-pop"><Mascot mood="kutlama" className="h-36 mx-auto" /><h2 className="text-3xl mt-3">Başardın!</h2><div className="my-3"><Stars n={done.stars} size={40} /></div><p>{done.note}</p><div className="grid gap-2 mt-6">{stage < STAGES_PER_GAME && <button className="btn-go" onClick={() => again(stage + 1)}>{stage + 1}. aşamaya geç</button>}<button className="btn-soft" onClick={() => again()}>Bir daha oyna</button><button className="btn-ghost" onClick={home}>Oyunlara dön</button></div></div>
        : g.skills ? <div className="text-center"><Mascot className="h-44 mx-auto" float /><button className="btn-go text-lg px-8 mt-5" onClick={() => setRound(true)}><Icon n="Play" size={20} fill="currentColor" />5 turu başlat</button></div> : <Game key={seed + stage} d={d} seed={seed} onDone={save} />}</main></div>;
}
