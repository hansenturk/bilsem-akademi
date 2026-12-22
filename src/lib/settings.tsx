import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { disk } from '../data/store.ts';

export interface Settings { fontScale: number; contrast: boolean; colorblind: boolean; motion: boolean; volume: number; muted: boolean; autoSpeak: boolean; showTimer: boolean }
const sysReduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEF: Settings = { fontScale: 1, contrast: false, colorblind: false, motion: !sysReduced, volume: 0.7, muted: false, autoSpeak: false, showTimer: false };
const Ctx = createContext<{ s: Settings; set: (p: Partial<Settings>) => void }>({ s: DEF, set: () => {} });
export const live: Settings = { ...DEF };
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(() => { try { return { ...DEF, ...JSON.parse(disk.get('_settings') ?? '{}') }; } catch { return DEF; } }); Object.assign(live, s);
  useEffect(() => { disk.set('_settings', JSON.stringify(s)); const d = document.documentElement; d.style.setProperty('--fs', String(s.fontScale)); d.dataset.contrast = s.contrast ? 'high' : ''; d.dataset.motion = s.motion ? 'on' : 'off'; }, [s]);
  const v = useMemo(() => ({ s, set: (p: Partial<Settings>) => setS((x) => ({ ...x, ...p })) }), [s]); return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const useSettings = () => useContext(Ctx);
