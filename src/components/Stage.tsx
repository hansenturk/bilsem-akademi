import { useEffect, useRef, useState } from 'react';
import type { Answer, Question } from '../engine/types.ts';
import type { Stroke } from '../data/schema.ts';
import { play, stopAudio, hush, speak } from '../lib/audio.ts';
import { useSettings } from '../lib/settings.tsx';
import { Board } from './boards.tsx';
import { SceneView } from './SceneView.tsx';
import { Icon } from './icons.tsx';
import { SpeakBtn } from './ui.tsx';

export const speech = (q: Question) => { const p = q.play; const opts = p.type === 'single' || p.type === 'multi' ? p.options.map((o) => o.text).filter((t) => t && !/^\d+\. ses$/.test(t)) : []; return q.prompt + (opts.length ? ` Seçenekler: ${opts.join('. ')}.` : ''); };
/** Uyaran (hafıza/ses) + yönerge + görsel + etkileşim alanı. Eğitim ve sınav ekranları ortak kullanır. */
export function Stage({ q, value, set, locked, reveal, exam, seen, onSeen, onDraw }: { q: Question; value: Answer; set: (a: Answer) => void; locked: boolean; reveal: boolean; exam?: boolean; seen?: boolean; onSeen?: () => void; onDraw?: (s: Stroke[]) => void }) {
  const st = q.stimulus; const [phase, setPhase] = useState<'hazir' | 'goster' | 'soru'>(st && !seen ? 'hazir' : 'soru'); const { s } = useSettings(); const [playing, setPlaying] = useState(false); const tm = useRef(0);
  useEffect(() => { if (s.autoSpeak) speak(speech(q)); return () => { hush(); stopAudio(); clearTimeout(tm.current); }; }, [q.id]); // eslint-disable-line
  useEffect(() => { if (phase !== 'goster' || st?.kind !== 'memory') return; const t = setTimeout(() => { setPhase('soru'); onSeen?.(); }, st.ms); return () => clearTimeout(t); }, [phase]); // eslint-disable-line
  const listen = () => { if (st?.kind !== 'sound') return; stopAudio(); setPlaying(true); tm.current = window.setTimeout(() => setPlaying(false), play(st.notes)); if (phase === 'hazir') { setPhase('soru'); onSeen?.(); } };
  return (
    <div className="space-y-5" data-q={q.id}>
      <div className="flex items-start gap-3 justify-center"><SpeakBtn text={speech(q)} /><h2 className="text-xl sm:text-2xl max-w-2xl pt-2 leading-snug" id="yonerge">{q.prompt}</h2></div>
      {st?.kind === 'memory' && phase !== 'soru' && <div className="grid justify-items-center gap-4">{phase === 'hazir' ? <div className="grid justify-items-center gap-4 py-10"><Icon n="Eye" size={56} className="text-violet" /><button type="button" className="btn-go text-xl px-8" onClick={() => setPhase('goster')} autoFocus><Icon n="Play" />Göster</button></div> : <><SceneView scene={st.scene} className="w-full max-h-[44dvh]" /><div className="w-64 h-3 rounded-full bg-navy/10 overflow-hidden" aria-hidden><div className="h-full bg-violet origin-left" style={{ animation: `drain ${st.ms}ms linear forwards` }} /></div></>}</div>}
      {st?.kind === 'sound' && <div className="grid justify-items-center"><button type="button" className="btn text-xl px-8 min-h-16 bg-violet text-white" onClick={listen} disabled={playing}><Icon n={playing ? 'Volume2' : 'Play'} />{playing ? 'Çalıyor' : phase === 'hazir' ? 'Dinle' : 'Tekrar dinle'}</button>{s.muted && <p className="text-sm text-mute mt-2">Ses kapalı. Üstteki ses düğmesinden açabilirsin.</p>}</div>}
      {phase === 'soru' && <>
        {q.scene && <SceneView scene={q.scene} className="mx-auto block w-full scene-main" pad={3} />}
        {st?.kind === 'memory' && !exam && !locked && <div className="text-center"><button type="button" className="btn-ghost !min-h-10 text-base" onClick={() => setPhase('hazir')}><Icon n="Repeat" size={18} />Tekrar göster</button></div>}
        <Board q={q} value={value} set={set} locked={locked} reveal={reveal} exam={exam} onDraw={onDraw} />
      </>}
    </div>
  );
}
