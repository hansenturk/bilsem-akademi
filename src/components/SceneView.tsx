import { memo, useId } from 'react';
import type { ColorName, Item, Scene, ShapeName, SolidName } from '../engine/types.ts';
import { describe, normCells } from '../engine/scene.ts';
import { OBJECTS } from '../engine/objects.ts';
import { useSettings } from '../lib/settings.tsx';
import { Icon } from './icons.tsx';

export const HEX: Record<ColorName, string> = { kirmizi: '#E5484D', mavi: '#3B82F6', sari: '#FBBF24', yesil: '#22A559', mor: '#8B5CF6', turuncu: '#F97316', pembe: '#EC6FB0', turkuaz: '#14B8C4', gri: '#94A3B8', siyah: '#1E293B', beyaz: '#FFFFFF', lacivert: '#172554' };
/** Okabe-Ito temelli, renk körlüğünde ayrışan palet; ayrıca şekillerin üstünde renk harfi gösterilir */
const CB: Record<ColorName, string> = { ...HEX, kirmizi: '#D55E00', mavi: '#0072B2', sari: '#F0E442', yesil: '#009E73', mor: '#5B2A86', turuncu: '#E69F00', pembe: '#CC79A7', turkuaz: '#56B4E9' };
const CODE: Partial<Record<ColorName, string>> = { kirmizi: 'K', mavi: 'M', sari: 'S', yesil: 'Y', mor: 'Mo', turuncu: 'T', pembe: 'P', turkuaz: 'Tk', gri: 'G' };
const shade = (h: string, k: number) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k + (k > 1 ? (k - 1) * 110 : 0)))).toString(16).padStart(2, '0')).join('');
const poly = (n: number, r: number, inner?: number) => Array.from({ length: inner ? n * 2 : n }, (_, i) => { const a = (Math.PI * 2 * i) / (inner ? n * 2 : n) - Math.PI / 2, q = inner && i % 2 ? inner : r; return `${(q * Math.cos(a)).toFixed(2)},${(q * Math.sin(a)).toFixed(2)}`; }).join('L');
export const PATHS: Record<ShapeName, string> = {
  daire: 'M-46,0A46,46 0 1 1 46,0A46,46 0 1 1 -46,0Z', kare: 'M-41,-41H41V41H-41Z', ucgen: `M${poly(3, 52)}Z`, yildiz: `M${poly(5, 52, 22)}Z`, altigen: `M${poly(6, 49)}Z`, besgen: `M${poly(5, 50)}Z`, eskenar: 'M0,-50L28,0L0,50L-28,0Z', arti: 'M-15,-46H15V-15H46V15H15V46H-15V15H-46V-15H-15Z',
  kalp: 'M0,44C-60,4 -48,-42 -22,-42C-8,-42 0,-32 0,-22C0,-32 8,-42 22,-42C48,-42 60,4 0,44Z', ay: 'M20,-46A48,48 0 1 0 20,46A40,40 0 1 1 20,-46Z', ok: 'M0,-48L36,-8H13V46H-13V-8H-36Z', damla: 'M0,-50C14,-24 34,-6 34,16A34,34 0 1 1 -34,16C-34,-6 -14,-24 0,-50Z', yarimdaire: 'M-46,23A46,46 0 0 1 46,23Z', yamuk: 'M-22,-30H22L46,30H-46Z', bayrak: 'M-28,-48L36,-24L-14,-2V48H-28Z', simsek: 'M8,-50L-30,8H-4L-8,50L30,-8H4Z',
};
function Solid({ s, c }: { s: SolidName; c: string }) {
  const l = shade(c, 1.35), d = shade(c, 0.72), st = { stroke: shade(c, 0.5), strokeWidth: 2.5, strokeLinejoin: 'round' as const };
  switch (s) {
    case 'kup': return <g {...st}><path d="M0,-46L40,-24L0,-2L-40,-24Z" fill={l} /><path d="M-40,-24L0,-2V44L-40,22Z" fill={c} /><path d="M40,-24L0,-2V44L40,22Z" fill={d} /></g>;
    case 'prizma': return <g {...st}><path d="M-46,-14L-22,-34H46L22,-14Z" fill={l} /><path d="M-46,-14H22V28H-46Z" fill={c} /><path d="M22,-14L46,-34V8L22,28Z" fill={d} /></g>;
    case 'kure': return <g><circle r="43" fill={c} {...st} /><ellipse rx="43" ry="13" fill="none" stroke={d} strokeWidth="2" strokeDasharray="5 5" /><circle cx="-15" cy="-17" r="10" fill={l} opacity=".9" /></g>;
    case 'silindir': return <g {...st}><path d="M-32,-30V30A32,12 0 0 0 32,30V-30Z" fill={c} /><ellipse cy="-30" rx="32" ry="12" fill={l} /></g>;
    case 'koni': return <g {...st}><path d="M0,-46L36,30A36,13 0 0 1 -36,30Z" fill={c} /><path d="M-36,30A36,13 0 0 1 36,30" fill="none" strokeDasharray="4 5" /></g>;
    case 'piramit': return <g {...st}><path d="M0,-44L-42,22L4,40Z" fill={c} /><path d="M0,-44L4,40L42,14Z" fill={d} /></g>;
  }
}
export function RobotGlyph() { return <g><rect x="-34" y="-30" width="68" height="64" rx="18" fill="#3B82F6" stroke="#172554" strokeWidth="5" /><path d="M0,-50L20,-28H-20Z" fill="#F59E0B" stroke="#172554" strokeWidth="4" strokeLinejoin="round" /><rect x="-24" y="-20" width="48" height="24" rx="11" fill="#172554" /><circle cx="-11" cy="-8" r="6" fill="#fff" /><circle cx="11" cy="-8" r="6" fill="#fff" /><rect x="-14" y="14" width="28" height="8" rx="4" fill="#DBEAFE" /></g>; }

function ItemView({ i, hex, pid, cb }: { i: Item; hex: Record<ColorName, string>; pid: string; cb: boolean }) {
  switch (i.k) {
    case 'shape': {
      const c = hex[i.c], f = i.fill ?? 'solid', k = i.size / 100; const fill = f === 'solid' ? c : f === 'outline' ? '#ffffffaa' : `url(#${pid}${f}-${i.c})`;
      return <g transform={`translate(${i.x},${i.y})`}><g transform={`rotate(${i.rot ?? 0}) scale(${k * (i.flip ? -1 : 1)},${k})`}><path d={PATHS[i.s]} fill={fill} stroke={f === 'solid' ? (i.c === 'beyaz' ? '#cbd5e1' : shade(c, 0.78)) : c} strokeWidth={f === 'solid' ? 3 : 8} strokeLinejoin="round" /></g>{cb && CODE[i.c] && i.size >= 20 && <text textAnchor="middle" dominantBaseline="central" fontSize={i.size * 0.26} fontWeight="700" fill="#111" stroke="#fff" strokeWidth={i.size * 0.05} paintOrder="stroke">{CODE[i.c]}</text>}</g>;
    }
    case 'obj': { const o = OBJECTS[i.o], c = i.sil ? '#172554' : hex[i.c ?? o.c]; return <g transform={`translate(${i.x},${i.y}) rotate(${i.rot ?? 0}) scale(${i.flip ? -1 : 1},1)`}><Icon n={o.l} x={-i.size / 2} y={-i.size / 2} width={i.size} height={i.size} strokeWidth={i.sil ? 2.2 : 1.7} color={i.sil ? c : shade(c, 0.72)} fill={c} fillOpacity={i.sil ? 1 : 0.38} /></g>; }
    case 'text': return <text x={i.x} y={i.y} fontSize={i.size} textAnchor="middle" dominantBaseline="central" fontFamily="var(--font-display)" fontWeight="600" fill={i.c ? hex[i.c] : '#172554'}>{i.t}</text>;
    case 'rect': return <rect x={i.x} y={i.y} width={i.w} height={i.h} rx={i.r ?? 0} fill={i.c ? hex[i.c] : 'transparent'} stroke={i.stroke ? (i.stroke === 'gri' ? '#cbd5e1' : hex[i.stroke]) : 'none'} strokeWidth={i.dash ? 3.5 : 2.5} strokeDasharray={i.dash ? '9 7' : undefined} />;
    case 'line': { const P = i.pts; const d = i.smooth && P.length > 2 ? `M${P[0]}` + P.slice(1).map((p, k) => { const a = P[k], m = (a[0] + p[0]) / 2; return Math.abs(p[0] - a[0]) > 20 ? `C${m},${a[1]} ${m},${p[1]} ${p[0]},${p[1]}` : `L${p}`; }).join('') : i.smooth ? `M${P[0]}C${(P[0][0] + P[1][0]) / 2},${P[0][1]} ${(P[0][0] + P[1][0]) / 2},${P[1][1]} ${P[1]}` : 'M' + P.join('L'); return <path d={d} fill="none" stroke={hex[i.c]} strokeWidth={i.w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={i.dash ? '9 7' : undefined} />; }
    case 'cells': { const n = normCells(i.cells), H = Math.max(...n.map((x) => x[0])) + 1, W = Math.max(...n.map((x) => x[1])) + 1, c = hex[i.c]; return <g transform={`translate(${i.x - (W * i.u) / 2},${i.y - (H * i.u) / 2})`}>{n.map(([r, k]) => <rect key={`${r},${k}`} x={k * i.u} y={r * i.u} width={i.u} height={i.u} fill={c} stroke={shade(c, 0.6)} strokeWidth="2" rx="2" />)}</g>; }
    case 'iso': {
      const u = i.u, c = hex[i.c], out: React.ReactNode[] = []; const px = (r: number, k: number) => (k - r) * u * 0.866, py = (r: number, k: number, z: number) => (r + k) * u * 0.5 - z * u; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      i.h.forEach((row, r) => row.forEach((h, k) => { for (let z = 0; z < h; z++) { const x = px(r, k), y = py(r, k, z); x0 = Math.min(x0, x - 0.866 * u); x1 = Math.max(x1, x + 0.866 * u); y0 = Math.min(y0, y - u); y1 = Math.max(y1, y + u); out.push(<g key={`${r}${k}${z}`} transform={`translate(${x},${y})`} stroke={shade(c, 0.45)} strokeWidth="1.8" strokeLinejoin="round"><path d={`M0,${-u}L${0.866 * u},${-u / 2}L0,0L${-0.866 * u},${-u / 2}Z`} fill={shade(c, 1.35)} /><path d={`M${-0.866 * u},${-u / 2}L0,0V${u}L${-0.866 * u},${u / 2}Z`} fill={c} /><path d={`M${0.866 * u},${-u / 2}L0,0V${u}L${0.866 * u},${u / 2}Z`} fill={shade(c, 0.72)} /></g>); } }));
      return <g transform={`translate(${i.x - (x0 + x1) / 2},${i.y - 20 - (y0 + y1) / 2})`}>{out}</g>;
    }
    case 'solid': return <g transform={`translate(${i.x},${i.y}) scale(${i.size / 100})`}><Solid s={i.s} c={hex[i.c]} /></g>;
    case 'robot': return <g transform={`translate(${i.x},${i.y}) rotate(${i.dir * 90}) scale(${i.size / 100})`}><RobotGlyph /></g>;
  }
}
export const SceneView = memo(function SceneView({ scene, className, label, pad = 2 }: { scene: Scene; className?: string; label?: string; pad?: number }) {
  const pid = useId().replace(/[^a-z0-9]/gi, ''); const { s } = useSettings(); const hex = s.colorblind ? CB : HEX; const pats = [...new Set(scene.items.flatMap((i) => (i.k === 'shape' && (i.fill === 'stripe' || i.fill === 'dots') ? [`${i.fill}-${i.c}`] : [])))];
  return (
    <svg viewBox={`${-pad} ${-pad} ${scene.w + pad * 2} ${scene.h + pad * 2}`} className={className} role="img" aria-label={label ?? (describe(scene) || 'boş')}>
      {pats.length > 0 && <defs>{pats.map((p) => { const [f, c] = p.split('-') as ['stripe' | 'dots', ColorName]; return <pattern key={p} id={`${pid}${p}`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform={f === 'stripe' ? 'rotate(45)' : undefined}><rect width="16" height="16" fill="#fff" />{f === 'stripe' ? <rect width="7" height="16" fill={hex[c]} /> : <circle cx="8" cy="8" r="4.2" fill={hex[c]} />}</pattern>; })}</defs>}
      {scene.items.map((i, k) => <ItemView key={k} i={i} hex={hex} pid={pid} cb={s.colorblind} />)}
    </svg>
  );
});
export const useHex = () => (useSettings().s.colorblind ? CB : HEX);
