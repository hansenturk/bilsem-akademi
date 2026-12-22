import { useMemo, useState } from 'react';
import type { ColorName, ShapeName } from '../../engine/types.ts';
import { SHAPE_TR, sc, shape } from '../../engine/scene.ts';
import { Icon } from '../../components/icons.tsx';
import { SceneView } from '../../components/SceneView.tsx';
import { cx } from '../../components/ui.tsx';
import { sfx } from '../../lib/audio.ts';
import { sudoku } from '../logic.ts';
import { starsBy, type GameProps } from './types.ts';
const SYM: [ShapeName, ColorName][] = [['yildiz', 'sari'], ['kalp', 'kirmizi'], ['kare', 'mavi'], ['ucgen', 'yesil'], ['daire', 'mor'], ['damla', 'turuncu']];
const Sy = ({ v }: { v: number }) => <SceneView scene={sc(shape(SYM[v][0], SYM[v][1], 50, 50, 74))} className="w-4/5" />;
export function Sudoku({ d, seed, onDone }: GameProps) {
  const n = d <= 4 ? 4 : 6; const { sol, puz } = useMemo(() => sudoku(n, n === 4 ? 4 + d : 8 + d * 1.5 | 0, seed), [n, d, seed]);
  const [g, setG] = useState(puz.map((r) => [...r])); const [sel, setSel] = useState<[number, number] | null>(null); const [miss, setMiss] = useState(0); const [bad, setBad] = useState('');
  const put = (v: number | null) => { if (!sel) return; const [i, j] = sel; const x = g.map((r) => [...r]); x[i][j] = v; setG(x); if (v === null) { setBad(''); return; } if (sol[i][j] !== v) { setMiss(miss + 1); setBad(`${i},${j}`); sfx.soft(); return; } setBad(''); sfx.tap(); if (x.every((r, a) => r.every((c, b) => c === sol[a][b]))) onDone(starsBy(miss, 1, 4), miss ? `Tamamladın, ${miss} kez fikir değiştirdin.` : 'Hiç yanlış yapmadan tamamladın.'); };
  return <div className="grid justify-items-center gap-5"><div className="grid bg-navy p-1 gap-px rounded-xl w-full max-w-md" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>{g.map((r, i) => r.map((v, j) => { const fixed = puz[i][j] !== null, on = sel?.[0] === i && sel[1] === j; return <button key={`${i}${j}`} data-cell={`${i},${j}`} data-sol={sol[i][j]} disabled={fixed} onClick={() => setSel([i, j])} aria-label={`${i + 1}. satır ${j + 1}. sütun: ${v === null ? 'boş' : SHAPE_TR[SYM[v][0]]}`} className={cx('aspect-square grid place-items-center', fixed ? 'bg-[#E8EEF8]' : on ? 'bg-[#FDE68A]' : bad === `${i},${j}` ? 'bg-[#FFEDD5]' : 'bg-white')} style={{ marginRight: (j + 1) % (n / 2) === 0 && j + 1 < n ? 4 : 0, marginBottom: i % 2 === 1 && i + 1 < n ? 4 : 0 }}>{v !== null && <Sy v={v} />}</button>; }))}</div>
    <p className="text-mute min-h-6" role="status">{bad ? 'Bu şekil satırda, sütunda ya da çerçevede yerini bulamadı. Başka birini dene.' : sel ? 'Şimdi bir şekil seç.' : 'Boş bir kareye dokun.'}</p>
    <div className="flex flex-wrap justify-center gap-2">{SYM.slice(0, n).map(([s], v) => <button key={s} data-sym={v} disabled={!sel} onClick={() => put(v)} aria-label={SHAPE_TR[s]} className="size-14 sm:size-16 grid place-items-center rounded-2xl bg-white border-2 border-line hover:border-brand disabled:opacity-50"><Sy v={v} /></button>)}<button disabled={!sel} onClick={() => put(null)} aria-label="Sil" className="size-14 sm:size-16 grid place-items-center rounded-2xl bg-white border-2 border-line disabled:opacity-50"><Icon n="Eraser" /></button></div></div>;
}
