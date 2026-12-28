import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { Role, User } from '../data/schema.ts';
import { store, useTable } from '../data/store.ts';
import { backend, homeOf } from '../services/backend.ts';
import { seedDemo } from '../services/seed.ts';
import { Mascot } from '../components/Mascot.tsx';

const Ctx = createContext<{ user: User | null; ready: boolean; setUser: (u: User | null) => void }>({ user: null, ready: false, setUser: () => {} });
export function AuthProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(null); const [ready, setReady] = useState(false); const users = useTable('users');
  useEffect(() => { void (async () => { try { if (backend.mode === 'demo') await seedDemo(); const u = await backend.restore(); setId(u?.id ?? null); } catch (e) { console.error(e); } finally { setReady(true); } })(); }, []);
  const user = users.find((u) => u.id === id && u.status === 'active') ?? null; return <Ctx.Provider value={{ user, ready, setUser: (u) => { /* Uzun süre açılmayınca tarayıcı kayıtları silmesin */ if (u) void navigator.storage?.persist?.().catch(() => {}); if (u && !store.get('users', u.id)) store.replaceAll({ users: [u] }); setId(u?.id ?? null); } }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
export const useUser = () => useContext(Ctx).user!;
export function Loading() { return <div className="min-h-dvh grid place-items-center"><div className="text-center"><Mascot className="h-32 mx-auto" float /><p className="mt-3 text-mute">Hazırlanıyor</p></div></div>; }
export function Guard({ role, children }: { role: Role; children: ReactNode }) { const { user, ready } = useAuth(); if (!ready) return <Loading />; if (!user) return <Navigate to={`/giris?rol=${role}`} replace />; if (user.role !== role) return <Navigate to={homeOf(user.role)} replace />; return children; }
