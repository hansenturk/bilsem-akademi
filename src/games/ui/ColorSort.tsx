import { useMemo, useState } from 'react';
import type { ColorName, ShapeName } from '../../engine/types.ts';
import { COLOR_TR } from '../../engine/scene.ts';
import { Icon } from '../../components/icons.tsx';
import { PATHS, useHex } from '../../components/SceneView.tsx';
import { cx } from '../../components/ui.tsx';
import { sfx } from '../../lib/audio.ts';
import { CAP, canPour, pour, tubes, tubesDone, type Tubes } from '../logic.ts';
import { starsBy, type GameProps } from './types.ts';
/** Renge ek olarak her rengin kendi işareti vardır (renk körlüğü). */
const C: [ColorName, ShapeName][] = [['mavi', 'daire'], ['sari', 'yildiz'], ['kirmizi', 'kalp'], ['yesil', 'ucgen'], ['mor', 'kare'], ['turuncu', 'arti'], ['turkuaz', 'damla']];
export function ColorSort({ d, seed, onDone }: GameProps) {
  const k = Math.min(7, 3 + Math.floor(d / 2)); const start = useMemo(() => tubes(k, seed), [k, seed]); const HEX = useHex(); const [hist, setHist] = useState<Tubes[]>([start]); const [sel, setSel] = useState<number | null>(null); const [moves, setMoves] = useState(0); const [no, setNo] = useState(-1); const t = hist.at(-1)!;
  const tap = (i: number) => { setNo(-1); if (sel === null) { if (t[i].length) setSel(i); return; } if (sel === i) { setSel(null); return; } if (!canPour(t, sel, i)) { setNo(i); setSel(t[i].length ? i : null); return; } const x = pour(t, sel, i); sfx.tap(); setHist([...hist, x]); setSel(null); setMoves(moves + 1); if (tubesDone(x)) onDone(starsBy(moves + 1, k * 4, k * 6), `${moves + 1} dökmede bütün renkleri ayırdın.`); };
  const stuck = !t.some((_, a) => t.some((_, b) => canPour(t, a, b)));
  return <div className="grid justify-items-center gap-6"><div className="flex flex-wrap justify-center gap-3 sm:gap-5 max-w-2xl">{t.map((x, i) => <button key={i} data-tube={i} onClick={() => tap(i)} aria-pressed={sel === i} aria-label={`${i + 1}. tüp, üstten alta: ${[...x].reverse().map((c) => COLOR_TR[C[c][0]]).join(', ') || 'boş'}`} className={cx('w-14 sm:w-16 h-60 rounded-b-[2rem] rounded-t-lg border-4 border-t-0 bg-white flex flex-col-reverse overflow-hidden transition-transform', sel === i ? '-translate-y-4 border-sun' : 'border-[#94A3B8]', no === i && 'a-shake')}>{x.map((c, j) => <span key={j} className="grid place-items-center w-full" style={{ height: `${88 / CAP}%`, background: HEX[C[c][0]] }}><svg viewBox="-50 -50 100 100" className="size-6" aria-hidden><path d={PATHS[C[c][1]]} fill="#fff" fillOpacity=".75" /></svg></span>)}</button>)}</div>
    <div className="flex flex-wrap justify-center items-center gap-3"><button className="btn-soft" disabled={hist.length < 2} onClick={() => { setHist(hist.slice(0, -1)); setSel(null); }}><Icon n="Undo2" size={20} />Geri al</button><span className="text-mute" role="status">{stuck && !tubesDone(t) ? 'Dökecek yer kalmadı. Geri alıp başka yol dene.' : `Dökme: ${moves}`}</span></div></div>;
}
