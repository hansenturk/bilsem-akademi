import { useEffect, useMemo, useRef, useState } from 'react';
import { categoryOf } from '../config/categories.ts';
import { fromId, isOpen, questionId, templateOf } from '../engine/index.ts';
import type { Answer, Question } from '../engine/types.ts';
import { evaluate } from '../engine/index.ts';
import type { AttemptCtx, Stroke } from '../data/schema.ts';
import { store } from '../data/store.ts';
import { recordAttempt, recordGuest, savePortfolio } from '../services/progress.ts';
import { sfx } from '../lib/audio.ts';
import { useSettings } from '../lib/settings.tsx';
import { fmtClock, nowIso, uid } from '../lib/util.ts';
import { answered } from './boards.tsx';
import { Icon } from './icons.tsx';
import { Mascot, type Mood } from './Mascot.tsx';
import { Stage } from './Stage.tsx';
import { Bar, Burst, Confirm, Modal, cx } from './ui.tsx';

/** Kod şablonu ya da editör kaydından soru yükler */
export function loadQuestion(id: string): Question { if (!id.startsWith('e:')) return fromId(id); const r = store.get('questions', id); if (!r) throw new Error('Soru bulunamadı'); return { ...(r.content as Question), id: r.id, grade: r.grade, level: r.level }; }
/** Çalışma sırasında bir soru yüklenemezse sayfa çökmez, yerine aynı türden (o da olmazsa kolay bir dizi) başka bir soru gelir. */
export function playable(id: string): Question { try { return loadQuestion(id); } catch (e) { const [t, g, l] = id.split('~'); for (const k of [t, 'lo-dizi']) for (let n = 0; n < 3; n++) { try { return fromId(questionId(k, /^[1-4]$/.test(g) ? Number(g) : 2, Number(l) || 3, `yedek${n}-${id.length}`)); } catch { /* sıradaki dene */ } } throw e; } }
const PRAISE = ['Harika, doğru ilişkiyi buldun.', 'Çok dikkatli baktın, tebrikler.', 'Tam isabet. Düşünme yolun çok iyi.', 'Süper, kuralı çözdün.', 'Bravo, bu soruyu ustaca çözdün.'];
const NUDGE = ['Bir kez daha düşünelim.', 'Az kaldı. Birlikte tekrar bakalım.', 'Güzel deneme. Küçük bir ayrıntı daha var.'];
export interface PlayerResult { total: number; correct: number; ms: number }
type Phase = 'coz' | 'tekrar' | 'dogru' | 'cozum';

export function Player({ ids, title, context, studentId, sessionId, onFinish, onExit, noHints, category, onRound, onProgress }: { /** Her çözülen sorudan sonra, turun o ana kadarki toplamı: yarıda bırakılan çalışma da istatistiğe girer. */ onProgress?: (r: PlayerResult) => void; /** Verilirse çalışma sınırsızdır: tur bitince çağrılır, üst bileşen ids listesine yeni tur ekler. */ onRound?: (r: PlayerResult) => void; ids: string[]; title: string; context: AttemptCtx; studentId: string | null; sessionId: string; onFinish: (r: PlayerResult) => void; onExit: () => void; noHints?: boolean; category?: string }) {
  const [i, setI] = useState(0); const q = useMemo(() => playable(ids[i]), [ids, i]); const [v, setV] = useState<Answer>(null); const [phase, setPhase] = useState<Phase>('coz'); const [hint, setHint] = useState(false); const [exit, setExit] = useState(false); const [report, setReport] = useState(false); const [steps, setSteps] = useState(0); const [msg, setMsg] = useState('');
  const t0 = useRef(Date.now()); const tries = useRef(0); const res = useRef({ correct: 0, ms: 0 }); const base = useRef(0); const strokes = useRef<Stroke[]>([]); const { s, set } = useSettings(); const [now, setNow] = useState(0); const foot = useRef<HTMLDivElement>(null);
  const cat = categoryOf(category ?? q.category); const open = isOpen(q); const locked = phase === 'dogru' || phase === 'cozum';
  useEffect(() => { t0.current = Date.now(); setNow(0); if (!s.showTimer) return; const t = setInterval(() => setNow(Date.now() - t0.current), 1000); return () => clearInterval(t); }, [i, s.showTimer]);
  useEffect(() => { if (phase !== 'cozum' || steps >= q.explain.length) return; const t = setTimeout(() => setSteps(steps + 1), steps ? 1100 : 250); return () => clearTimeout(t); }, [phase, steps, q]);
  const finish = (response: Answer, ok: boolean) => { const ms = Date.now() - t0.current; res.current.ms += ms; if (ok) res.current.correct++; if (studentId) { recordAttempt({ studentId, q, response, hints: (hint ? 1 : 0) + tries.current, ms, context, sessionId }); if (open && strokes.current.length) savePortfolio(studentId, q, strokes.current); } else recordGuest(q, open ? null : response, (hint ? 1 : 0) + tries.current, ms); onProgress?.({ total: i - base.current + 1, ...res.current }); };
  const check = () => {
    if (open) { finish(null, true); setMsg('Çizimin portfolyona eklendi. Hayal gücünü çok iyi kullandın.'); setPhase('dogru'); sfx.good(); return; }
    if (evaluate(q, v)) { finish(v, true); setMsg(PRAISE[(i + tries.current) % PRAISE.length]); setPhase('dogru'); sfx.good(); return; }
    sfx.soft(); if (noHints) { finish(v, false); setMsg('Bu soruyu birlikte inceleyelim.'); setV(q.answer); setPhase('cozum'); setSteps(0); return; }
    const why = q.play.type === 'single' ? q.play.options.find((o) => o.id === v)?.why : undefined; tries.current++; setMsg(`${NUDGE[tries.current % NUDGE.length]} ${why ?? q.hint}`); setPhase('tekrar');
  };
  const solve = () => { finish(v, false); setMsg('Bu soruyu birlikte inceleyelim.'); setV(q.answer); setSteps(0); setPhase('cozum'); };
  const last = i + 1 >= ids.length, inRound = ids.length - base.current;
  /** Yalnızca bu turda bitirilen sorular; önceki turlar onRound ile zaten bildirildi. */
  const stop = () => onFinish({ total: i - base.current + (locked ? 1 : 0), ...res.current });
  /** Yanlış denenip yarıda bırakılan soru da kaydedilir. */
  const leave = () => { const half = !locked && tries.current > 0; if (half) finish(v, evaluate(q, v)); if (onRound && (i || locked || half)) onFinish({ total: i - base.current + (locked || half ? 1 : 0), ...res.current }); else onExit(); };
  const next = () => { if (last) { if (!onRound) { onFinish({ total: ids.length, ...res.current }); return; } onRound({ total: inRound, ...res.current }); res.current = { correct: 0, ms: 0 }; base.current = i + 1; } tries.current = 0; strokes.current = []; setV(null); setPhase('coz'); setHint(false); setSteps(0); setI(i + 1); window.scrollTo({ top: 0 }); };
  const mood: Mood = phase === 'dogru' ? 'kutlama' : phase === 'coz' ? 'merakli' : 'dusunen'; const bubble = phase === 'coz' ? (hint ? q.hint : '') : locked && last && onRound && inRound >= 5 ? `${msg} ${i + 1} soru oldu! Devam edebilir ya da ara verebilirsin.` : msg;
  return (
    <div className="min-h-dvh flex flex-col bg-paper"><Burst on={phase === 'dogru'} />
      <header className="sticky top-0 z-30 bg-white border-b-2 border-line"><div className="max-w-5xl mx-auto px-3 sm:px-5 py-2.5 flex items-center gap-3"><button type="button" className="size-11 grid place-items-center rounded-xl hover:bg-navy/5" onClick={() => (i || v || locked ? setExit(true) : onExit())} aria-label="Çıkış"><Icon n="X" /></button>
        <div className="flex-1 min-w-0"><div className="flex justify-between gap-3 text-sm font-medium mb-1"><span className="truncate" style={{ color: cat.ink }}>{title}</span><span className="text-mute whitespace-nowrap">{onRound ? `Soru ${i + 1}` : `Soru ${i + 1} / ${ids.length}`}{s.showTimer && ` (${fmtClock(now)})`}</span></div><Bar v={i - base.current + (locked ? 1 : 0)} max={inRound} color={cat.color} label="İlerleme" /></div>
        <button type="button" className="size-11 grid place-items-center rounded-xl hover:bg-navy/5" onClick={() => set({ muted: !s.muted })} aria-label={s.muted ? 'Sesi aç' : 'Sesi kapat'} aria-pressed={s.muted}><Icon n={s.muted ? 'VolumeX' : 'Volume2'} /></button></div></header>
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6"><div key={q.id}><Stage q={q} value={v} set={(x) => { setV(x); if (phase === 'tekrar') setPhase('coz'); }} locked={locked} reveal={locked && !open} onDraw={(x) => { strokes.current = x; }} /></div>
        {phase === 'cozum' && <ol className="mt-6 max-w-2xl mx-auto space-y-2" aria-live="polite">{q.explain.slice(0, steps).map((e, k) => <li key={k} className="a-pop flex gap-3 items-start bg-white rounded-2xl p-3 border-2" style={{ borderColor: cat.color }}><Icon n="Lightbulb" className="shrink-0 mt-0.5" color={cat.ink} /><span>{e}</span></li>)}</ol>}</main>
      <footer ref={foot} className={cx('sticky bottom-0 z-30 border-t-2 border-line transition-colors', phase === 'dogru' ? 'bg-[#DCFCE7]' : phase === 'coz' ? 'bg-white' : 'bg-[#FEF3C7]')} style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}><div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3">
        <Mascot mood={mood} className="h-14 sm:h-16 shrink-0" /><p className="flex-1 min-w-40 font-medium text-navy leading-snug" role="status">{bubble}</p>
        <div className="flex flex-wrap gap-2 ml-auto justify-end">
          {phase === 'coz' && !noHints && <button type="button" className="btn-ghost !px-3" disabled={hint} onClick={() => setHint(true)}><Icon n="Lightbulb" size={20} />İpucu</button>}
          {(phase === 'coz' || phase === 'tekrar') && tries.current > 0 && <button type="button" className="btn-soft" onClick={solve}>Çözümü göster</button>}
          {(phase === 'coz' || phase === 'tekrar') && <button type="button" className="btn-main" disabled={!answered(q, v) || phase === 'tekrar'} onClick={check}>{open ? 'Bitirdim' : phase === 'tekrar' ? 'Yeniden seç' : 'Kontrol et'}</button>}
          {locked && <><button type="button" className="btn-ghost !px-3" onClick={() => setReport(true)} aria-label="Soruda hata bildir"><Icon n="Flag" size={20} /></button>{onRound && <button type="button" className="btn-soft" onClick={stop}>Bitir</button>}<button type="button" className="btn-main" onClick={next} autoFocus>{last && !onRound ? 'Sonucu gör' : 'Sonraki soru'}<Icon n="ArrowRight" size={20} /></button></>}
        </div></div></footer>
      {exit && <Confirm title="Çalışmayı bitirelim mi?" text={studentId ? 'Çözdüğün sorular kaydedildi. İstediğin zaman yeni bir çalışmaya başlayabilirsin.' : 'Çözdüğün sorular bu cihazda bekliyor. Öğrenci hesabıyla girince istatistiklerine ekleyebilirsin.'} yes={onRound && (i || locked) ? 'Bitir ve sonucu gör' : 'Çık'} onYes={leave} onClose={() => setExit(false)} />}{report && <ReportModal q={q} by={studentId} onClose={() => setReport(false)} />}
    </div>
  );
}
export function ReportModal({ q, by, onClose }: { q: Question; by: string | null; onClose: () => void }) {
  const [sent, setSent] = useState(false); const R = ['Doğru cevap yanlış görünüyor', 'Birden fazla doğru cevap var', 'Yönerge anlaşılmıyor', 'Görsel düzgün görünmüyor'];
  return <Modal title="Soruda bir sorun mu var?" onClose={onClose}>{sent ? <p>Bildirimin yöneticiye iletildi. Teşekkürler.</p> : by ? <div className="grid gap-2">{R.map((r) => <button key={r} className="btn-soft !justify-start" onClick={() => { store.put('content_reports', { id: uid(), reporter_id: by, question_id: q.id, reason: r, status: 'acik', created_at: nowIso() }); setSent(true); }}>{r}</button>)}</div> : <p>Bildirim göndermek için öğrenci hesabıyla giriş yap. Soru: {templateOf(q.templateId)?.name}</p>}</Modal>;
}
