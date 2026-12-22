import { Suspense, lazy } from 'react';
import { HashRouter, Link, MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, Guard, Loading } from './lib/auth.tsx';
import { SettingsProvider } from './lib/settings.tsx';
import { useSetting } from './lib/brand.ts';
import { disabledTemplates } from './engine/index.ts';
import { Mascot } from './components/Mascot.tsx';
import { Landing } from './pages/public/Landing.tsx';
import { Login, Register } from './pages/public/Auth.tsx';
import { Official, Pricing, Privacy, Sample } from './pages/public/Info.tsx';
declare const __SINGLE__: boolean;
const L = <M, K extends keyof M>(f: () => Promise<M>, k: K) => lazy(async () => ({ default: (await f())[k] as React.ComponentType }));
const home = () => import('./pages/student/Home.tsx'), mods = () => import('./pages/student/Modules.tsx'), prac = () => import('./pages/student/Practice.tsx'), exam = () => import('./pages/student/Exams.tsx'), grow = () => import('./pages/student/Growth.tsx'), me = () => import('./pages/student/Me.tsx'), game = () => import('./games/Games.tsx');
const StudentShell = L(() => import('./pages/student/Shell.tsx'), 'StudentShell'), StudentHome = L(home, 'StudentHome'), Modules = L(mods, 'Modules'), ModuleDetail = L(mods, 'ModuleDetail'), ModuleStop = L(mods, 'ModuleStop'), Practice = L(prac, 'Practice'), Bank = L(prac, 'Bank'), Exams = L(exam, 'Exams'), ExamRun = L(exam, 'ExamRun'), ExamResultPage = L(exam, 'ExamResultPage'), Tasks = L(grow, 'Tasks'), Growth = L(grow, 'Growth'), Badges = L(grow, 'Badges'), Profile = L(me, 'Profile'), SettingsPage = L(me, 'SettingsPage'), GamesPage = L(game, 'GamesPage'), GamePlay = L(game, 'GamePlay');
const Parent = L(() => import('./pages/parent/Parent.tsx'), 'ParentApp'), Teacher = L(() => import('./pages/teacher/Teacher.tsx'), 'TeacherApp'), Admin = L(() => import('./pages/admin/Admin.tsx'), 'AdminApp');
function TemplateSwitch() { const off = useSetting<string[]>('templates_off', []); disabledTemplates.clear(); off.forEach((x) => disabledTemplates.add(x)); return null; }
const Router = __SINGLE__ ? MemoryRouter : HashRouter;
const NotFound = () => <div className="min-h-dvh grid place-items-center text-center p-6"><div><Mascot className="h-40 mx-auto" mood="dusunen" /><h1 className="text-3xl mt-4">Bu sayfa haritada yok</h1><Link to="/" className="btn-main mt-5">Ana sayfaya dön</Link></div></div>;
export function App() {
  return <SettingsProvider><AuthProvider><TemplateSwitch /><Router><Suspense fallback={<Loading />}><Routes>
    <Route path="/" element={<Landing />} /><Route path="/giris" element={<Login />} /><Route path="/kayit" element={<Register />} /><Route path="/ornek/:grade" element={<Sample />} /><Route path="/gizlilik" element={<Privacy />} /><Route path="/bilsem-bilgi" element={<Official />} /><Route path="/uyelik" element={<Pricing />} />
    <Route path="/ogrenci" element={<Guard role="student"><Outlet /></Guard>}>
      <Route path="calis" element={<Practice />} /><Route path="moduller/:cat/durak/:n" element={<ModuleStop />} /><Route path="deneme/:id" element={<ExamRun />} /><Route path="oyunlar/:id" element={<GamePlay />} />
      <Route element={<StudentShell />}><Route index element={<StudentHome />} /><Route path="moduller" element={<Modules />} /><Route path="moduller/:cat" element={<ModuleDetail />} /><Route path="oyunlar" element={<GamesPage />} /><Route path="soru-bankasi" element={<Bank />} /><Route path="denemeler" element={<Exams />} /><Route path="sonuc/:id" element={<ExamResultPage />} /><Route path="gorevler" element={<Tasks />} /><Route path="gelisim" element={<Growth />} /><Route path="rozetler" element={<Badges />} /><Route path="profil" element={<Profile />} /><Route path="ayarlar" element={<SettingsPage />} /></Route></Route>
    <Route path="/veli/*" element={<Guard role="parent"><Parent /></Guard>} /><Route path="/ogretmen/*" element={<Guard role="teacher"><Teacher /></Guard>} /><Route path="/yonetici/*" element={<Guard role="admin"><Admin /></Guard>} />
    <Route path="*" element={<NotFound />} /></Routes></Suspense></Router></AuthProvider></SettingsProvider>;
}
