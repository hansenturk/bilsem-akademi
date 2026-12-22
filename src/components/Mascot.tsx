import type { Avatar } from '../data/schema.ts';

export type Mood = 'mutlu' | 'dusunen' | 'kutlama' | 'merakli';
/** Bilge: astronot baykuş. Özgün çizim. */
export function Mascot({ mood = 'mutlu', className, float = false }: { mood?: Mood; className?: string; float?: boolean }) {
  const look = mood === 'dusunen' ? [5, -7] : mood === 'merakli' ? [-5, 2] : [0, 0]; const happy = mood === 'kutlama';
  return (
    <svg viewBox="0 0 240 270" className={`${className ?? ''} ${float ? 'a-bob' : ''}`} role="img" aria-label="Bilge, astronot baykuş">
      <ellipse cx="120" cy="258" rx="58" ry="8" fill="#0b1638" opacity=".25" />
      <g stroke="#0f1b45" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
        <path d={happy ? 'M58 158C20 140 14 104 26 84C40 104 58 120 70 132Z' : 'M60 150C30 160 22 196 34 222C52 214 66 196 72 178Z'} fill="#7C4DE8" /><path d={happy ? 'M182 158C220 140 226 104 214 84C200 104 182 120 170 132Z' : 'M180 150C210 160 218 196 206 222C188 214 174 196 168 178Z'} fill="#7C4DE8" />
        <path d="M60 150C60 118 180 118 180 150V206C180 238 152 252 120 252C88 252 60 238 60 206Z" fill="#F8FAFC" /><path d="M84 176C84 160 156 160 156 176V206C156 224 138 232 120 232C102 232 84 224 84 206Z" fill="#DBEAFE" />
        <path d="M94 250l-8 9M104 251v10M114 250l6 9M126 250l-4 9M136 251v10M146 250l8 9" stroke="#F59E0B" strokeWidth="6" />
        <circle cx="120" cy="92" r="80" fill="#C9DDFF" fillOpacity=".28" />
        <path d="M66 46L60 14L98 34C112 29 128 29 142 34L180 14L174 46C188 64 192 88 184 110C174 138 146 148 120 148C94 148 66 138 56 110C48 88 52 64 66 46Z" fill="#8B5CF6" />
        <path d="M120 58C104 44 72 52 66 82C62 108 84 128 104 124C112 122 118 116 120 108C122 116 128 122 136 124C156 128 178 108 174 82C168 52 136 44 120 58Z" fill="#EDE9FE" />
      </g>
      {happy ? <g fill="none" stroke="#0f1b45" strokeWidth="7" strokeLinecap="round"><path d="M78 90Q92 72 106 90" /><path d="M134 90Q148 72 162 90" /></g> : <g className="eye"><circle cx="92" cy="86" r="20" fill="#fff" stroke="#0f1b45" strokeWidth="4" /><circle cx="148" cy="86" r="20" fill="#fff" stroke="#0f1b45" strokeWidth="4" /><circle cx={93 + look[0]} cy={87 + look[1]} r="11" fill="#0f1b45" /><circle cx={147 + look[0]} cy={87 + look[1]} r="11" fill="#0f1b45" /><circle cx={97 + look[0]} cy={82 + look[1]} r="4" fill="#fff" /><circle cx={151 + look[0]} cy={82 + look[1]} r="4" fill="#fff" /></g>}
      <path d="M120 96L132 110L120 124L108 110Z" fill="#F59E0B" stroke="#0f1b45" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="120" cy="92" r="80" fill="none" stroke="#fff" strokeWidth="6" /><path d="M58 60C68 38 86 26 104 21" stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none" opacity=".85" />
      <rect x="82" y="162" width="76" height="16" rx="8" fill="#F59E0B" stroke="#0f1b45" strokeWidth="4" /><path d="M120 190l5 10 11 1.5-8 8 2 11-10-5.5-10 5.5 2-11-8-8 11-1.5z" fill="#F59E0B" />
    </svg>
  );
}
const Face = ({ y = 50 }: { y?: number }) => <g><g className="eye"><circle cx="37" cy={y} r="8" fill="#fff" /><circle cx="63" cy={y} r="8" fill="#fff" /><circle cx="38" cy={y + 1} r="4.5" fill="#0f1b45" /><circle cx="62" cy={y + 1} r="4.5" fill="#0f1b45" /></g></g>;
export function AvatarView({ a, className }: { a: Avatar; className?: string }) {
  const s = { stroke: '#0f1b45', strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="Avatar"><rect width="100" height="100" rx="26" fill={a.color} fillOpacity=".22" />
      {a.acc === 'pelerin' && <path d="M22 66L8 98H92L78 66Z" fill="#E5484D" {...s} />}
      {a.base === 'baykus' && <g><path d="M26 34L23 14L42 25Q50 23 58 25L77 14L74 34C84 54 78 86 50 86C22 86 16 54 26 34Z" fill={a.color} {...s} /><ellipse cx="50" cy="72" rx="15" ry="10" fill="#fff" opacity=".6" /><Face y={47} /><path d="M50 53L56 60L50 67L44 60Z" fill="#F59E0B" {...s} strokeWidth="2.5" /></g>}
      {a.base === 'robot' && <g><path d="M50 26V14" {...s} /><circle cx="50" cy="12" r="5" fill="#F59E0B" {...s} /><rect x="20" y="26" width="60" height="50" rx="16" fill={a.color} {...s} /><rect x="27" y="36" width="46" height="24" rx="11" fill="#0f1b45" /><Face y={48} /><path d="M40 68H60" {...s} stroke="#fff" /><path d="M36 76V88M64 76V88" {...s} /></g>}
      {a.base === 'kedi' && <g><path d="M22 46L20 16L40 28H60L80 16L78 46C84 72 68 86 50 86C32 86 16 72 22 46Z" fill={a.color} {...s} /><Face y={50} /><path d="M46 62H54L50 67Z" fill="#EC6FB0" {...s} strokeWidth="2" /><path d="M50 67Q46 74 40 71M50 67Q54 74 60 71M22 60H8M22 66L10 70M78 60H92M78 66L90 70" fill="none" {...s} strokeWidth="2.5" /></g>}
      {a.base === 'uzayli' && <g><path d="M36 26L28 10M64 26L72 10" {...s} /><circle cx="27" cy="9" r="5" fill="#F59E0B" {...s} /><circle cx="73" cy="9" r="5" fill="#F59E0B" {...s} /><path d="M50 20C80 20 86 48 74 66C66 80 58 88 50 88C42 88 34 80 26 66C14 48 20 20 50 20Z" fill={a.color} {...s} /><g className="eye"><ellipse cx="36" cy="50" rx="10" ry="13" fill="#0f1b45" transform="rotate(-18 36 50)" /><ellipse cx="64" cy="50" rx="10" ry="13" fill="#0f1b45" transform="rotate(18 64 50)" /><circle cx="39" cy="45" r="3.5" fill="#fff" /><circle cx="67" cy="45" r="3.5" fill="#fff" /></g><path d="M43 73Q50 79 57 73" fill="none" {...s} /></g>}
      {a.acc === 'kask' && <g><circle cx="50" cy="50" r="45" fill="#C9DDFF" fillOpacity=".25" stroke="#fff" strokeWidth="5" /><path d="M16 38C20 24 30 15 40 12" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" /></g>}
      {a.acc === 'fular' && <path d="M26 78Q50 92 74 78L76 86Q50 100 24 86ZM62 86L70 99L56 96Z" fill="#E5484D" {...s} />}{a.acc === 'gozluk' && <g fill="none" {...s} strokeWidth="4"><circle cx="37" cy="49" r="13" /><circle cx="63" cy="49" r="13" /></g>}
      {a.acc === 'sapka' && <g {...s}><path d="M30 26C32 4 68 4 70 26Z" fill="#B45309" /><path d="M14 27Q50 38 86 27Q50 16 14 27Z" fill="#D97706" /></g>}{a.acc === 'kulaklik' && <g {...s}><path d="M16 52C14 4 86 4 84 52" fill="none" strokeWidth="6" /><rect x="8" y="46" width="15" height="24" rx="7" fill="#F59E0B" /><rect x="77" y="46" width="15" height="24" rx="7" fill="#F59E0B" /></g>}{a.acc === 'tac' && <path d="M26 28L20 4L38 14L50 0L62 14L80 4L74 28Z" fill="#FBBF24" {...s} />}
    </svg>
  );
}
