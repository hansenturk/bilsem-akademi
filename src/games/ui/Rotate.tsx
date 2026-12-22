import { useMemo, useState } from 'react';
import { DISTINCT, OBJECTS } from '../../engine/objects.ts';
import { Rng } from '../../engine/rng.ts';
import { obj, sc } from '../../engine/scene.ts';
import { SceneView } from '../../components/SceneView.tsx';
import { sfx } from '../../lib/audio.ts';
import { starsBy, type GameProps } from './types.ts';
const BG = ['#DBEAFE', '#FDE68A', '#BBF7D0', '#FBCFE8', '#C7D2FE', '#FED7AA', '#A5F3FC', '#E9D5FF'];
export function Rotate({ d, seed, onDone }: GameProps) {
  const n = d <= 2 ? 2 : d <= 5 ? 3 : 4; const p = useMemo(() => { const r = new Rng(seed); const o = r.sample(DISTINCT, 3); return { o, bg: r.shuffle(BG), rot: Array.from({ length: n * n }, () => r.int(1, 3)) }; }, [seed, n]); const [rot, setRot] = useState(p.rot); const [m, setM] = useState(0); const par = p.rot.reduce((a, x) => a + (4 - x), 0); const done = rot.every((x) => x % 4 === 0);
  // Halkalar köşeden başladığı için her karenin tek bir doğru yönü vardır.
  const pic = <><rect width="100" height="100" fill={p.bg[0]} />{[130, 112, 94, 76, 58, 40, 22].map((r, i) => <circle key={r} cx="4" cy="96" r={r} fill={p.bg[(i + 1) % 8]} />)}{p.o.map((k, i) => <svg key={k} x={[8, 46, 38][i]} y={[8, 14, 54][i]} width={[42, 44, 46][i]} height={[42, 44, 46][i]}><SceneView scene={sc(obj(k))} label={OBJECTS[k].tr} /></svg>)}</>;
  const tap = (i: number) => { if (done) return; const x = [...rot]; x[i]++; setRot(x); setM(m + 1); sfx.tap(); if (x.every((q) => q % 4 === 0)) onDone(starsBy(m + 1, par + 2, par * 2), `${m + 1} dokunuşta resmi düzelttin.`); };
  return <div className="grid justify-items-center gap-4"><div className="grid gap-1 w-full max-w-[min(28rem,58dvh)]" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>{rot.map((r, i) => <button key={i} data-rot={r % 4} onClick={() => tap(i)} aria-label={`${i + 1}. kare, ${(r % 4) * 90} derece dönük`} className="aspect-square overflow-hidden rounded-lg"><svg viewBox={`${((i % n) * 100) / n} ${(Math.floor(i / n) * 100) / n} ${100 / n} ${100 / n}`} className="size-full transition-transform duration-200" style={{ transform: `rotate(${r * 90}deg)` }}>{pic}</svg></button>)}</div><p className="text-mute" role="status">Dokunuş: {m}</p></div>;
}
