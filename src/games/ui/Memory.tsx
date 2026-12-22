import { useEffect, useMemo, useRef, useState } from 'react';
import { DISTINCT, OBJECTS } from '../../engine/objects.ts';
import { Rng } from '../../engine/rng.ts';
import { obj, sc } from '../../engine/scene.ts';
import { SceneView } from '../../components/SceneView.tsx';
import { cx } from '../../components/ui.tsx';
import { sfx } from '../../lib/audio.ts';
import { starsBy, type GameProps } from './types.ts';
export function Memory({ d, seed, onDone }: GameProps) {
  const pairs = Math.min(10, 3 + Math.floor(d * 0.9));
  const cards = useMemo(() => { const r = new Rng(seed); return r.shuffle(r.sample(DISTINCT, pairs).flatMap((x) => [x, x])); }, [seed, pairs]);
  const [open, setOpen] = useState<number[]>([]); const [found, setFound] = useState<string[]>([]); const [moves, setMoves] = useState(0); const t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || found.includes(cards[i])) return; const o = [...open, i]; setOpen(o); sfx.tap(); if (o.length < 2) return;
    const m = moves + 1; setMoves(m); const same = cards[o[0]] === cards[o[1]];
    t.current = window.setTimeout(() => { setOpen([]); if (!same) return; const f = [...found, cards[i]]; setFound(f); if (f.length === pairs) onDone(starsBy(m, pairs * 2, pairs * 3), `${m} hamlede ${pairs} eş buldun.`); }, same ? 450 : 1100);
  };
  const cols = pairs * 2 <= 8 ? 'grid-cols-4' : pairs * 2 <= 12 ? 'grid-cols-4 sm:grid-cols-6' : 'grid-cols-4 sm:grid-cols-5';
  return <div><p className="text-center mb-4 text-mute" role="status">Hamle: {moves}, bulunan eş: {found.length}/{pairs}</p><div className={cx('grid gap-2.5 sm:gap-3 max-w-xl mx-auto', cols)}>{cards.map((c, i) => { const up = open.includes(i) || found.includes(c); return <button key={i} data-card={c} onClick={() => flip(i)} aria-label={up ? `${i + 1}. kart: ${OBJECTS[c].tr}` : `${i + 1}. kart kapalı`} className={cx('aspect-square rounded-2xl border-4 grid place-items-center transition-colors', up ? 'bg-white' : 'bg-[#0E7490] border-[#0E7490]', found.includes(c) ? 'border-leaf' : up && 'border-[#06B6D4]')}>{up ? <SceneView scene={sc(obj(c))} className="w-4/5 a-pop" /> : <span className="size-1/3 rounded-full border-4 border-white/50" />}</button>; })}</div></div>;
}
