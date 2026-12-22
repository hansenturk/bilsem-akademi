import { useState } from 'react';
import { evaluate } from '../engine/index.ts';
import type { Answer, Question } from '../engine/types.ts';
import { sfx } from '../lib/audio.ts';
import { Stage } from './Stage.tsx';
import { answered } from './boards.tsx';
import { Icon } from './icons.tsx';
/** Kayıt tutmayan tek soruluk deneme alanı */
export function MiniPlay({ q, onNext, nextLabel = 'Başka bir soru' }: { q: Question; onNext?: () => void; nextLabel?: string }) {
  const [v, setV] = useState<Answer>(null); const [st, setSt] = useState<'coz' | 'dogru' | 'yanlis'>('coz'); const ok = st === 'dogru';
  return <div><Stage q={q} value={v} set={(x) => { setV(x); if (st === 'yanlis') setSt('coz'); }} locked={ok} reveal={ok} /><div className="mt-5 flex flex-wrap items-center justify-center gap-3 min-h-12"><p role="status" className="font-medium text-navy text-center">{ok ? 'Harika, doğru ilişkiyi buldun.' : st === 'yanlis' ? `Bir kez daha düşünelim. ${q.hint}` : ''}</p>{ok ? onNext && <button className="btn-go" onClick={onNext}>{nextLabel}<Icon n="ArrowRight" size={20} /></button> : <button className="btn-main" disabled={!answered(q, v) || st === 'yanlis'} onClick={() => { const r = evaluate(q, v); setSt(r ? 'dogru' : 'yanlis'); r ? sfx.good() : sfx.soft(); }}>Kontrol et</button>}</div></div>;
}
