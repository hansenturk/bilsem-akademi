import { useRef, useState } from 'react';
/** İşaretçi tabanlı sürükle-bırak: fare, kalem ve dokunmatikte aynı çalışır. Kısa dokunuş onTap'e düşer (sürüklemeye alternatif). */
export function useDrag(o: { onDrop: (id: string, target: string) => void; onTap: (id: string) => void; disabled?: boolean }) {
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | null>(null); const st = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null); const skip = useRef(false);
  const bind = (id: string) => ({
    onPointerDown: (e: React.PointerEvent) => { if (o.disabled || e.button) return; skip.current = false; st.current = { id, x: e.clientX, y: e.clientY, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e: React.PointerEvent) => { const s = st.current; if (!s || s.id !== id) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (!s.moved && Math.hypot(dx, dy) < 8) return; s.moved = true; setDrag({ id, dx, dy }); },
    onPointerUp: (e: React.PointerEvent) => { const s = st.current; st.current = null; if (s?.moved) { skip.current = true; const me = e.currentTarget; const el = document.elementsFromPoint(e.clientX, e.clientY).filter((x) => !me.contains(x)).map((x) => x.closest<HTMLElement>('[data-drop]')).find((x) => x && x.dataset.drop !== id); setDrag(null); if (el) o.onDrop(id, el.dataset.drop!); } },
    onPointerCancel: () => { st.current = null; setDrag(null); },
    onClick: () => { if (skip.current) { skip.current = false; return; } if (!o.disabled) o.onTap(id); },
    style: { touchAction: 'none' as const, ...(drag?.id === id ? { transform: `translate(${drag.dx}px,${drag.dy}px) scale(1.05)`, zIndex: 40, position: 'relative' as const, transition: 'none' } : {}) },
  });
  return { bind, dragging: drag?.id ?? null };
}
