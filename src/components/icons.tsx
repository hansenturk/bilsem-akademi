import * as I from './iconset.ts';
import type { LucideProps } from 'lucide-react';
export function Icon({ n, ...p }: { n: string } & LucideProps) { const C = (I as unknown as Record<string, React.ComponentType<LucideProps>>)[n] ?? I.Circle; return <C aria-hidden {...p} />; }
