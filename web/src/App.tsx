import { ComponentType, useEffect, useState } from 'react';
import { Home as HomeIcon, LayoutGrid, LogOut, PlusCircle, User } from 'lucide-react';
import { useAuth } from './auth';
import { ErrorBoundary } from './ErrorBoundary';
import { signOutUser } from './firebase';
import { GoogleButton } from './GoogleButton';
import { Home } from './Home';
import { Logo } from './logo';
import { About, CreatePage, Dashboard, Help, Privacy, Templates, Terms } from './pages';
import { Avatar, ProfileProvider, useProfile } from './profile';
import { ProfilePage } from './ProfilePage';
import { Published } from './Published';
import { go, Link, useLocation } from './router';
import { ThemeToggle } from './theme';

const SignIn = () => {
  const { user } = useAuth();
  return <div className="max-w-sm mx-auto px-4 py-16"><div className="make-card p-6 text-center">
    <h1 className="text-xl font-extrabold">Welcome to MakeSite</h1><p className="text-sm text-slate-500 mt-1 mb-5">Sign in to publish and manage your websites.</p>
    {user ? <Link to="/dashboard" className="make-btn make-btn-primary">Go to my websites</Link> : <GoogleButton />}
  </div></div>;
};
const ROUTES: Record<string, ComponentType> = { '': Home, create: CreatePage, dashboard: Dashboard, profile: ProfilePage, templates: Templates, signin: SignIn, about: About, help: Help, privacy: Privacy, terms: Terms };
const NAV = [['/create', 'Create'], ['/templates', 'Ideas'], ['/dashboard', 'My websites'], ['/help', 'Help']];

function AccountMenu({ path }: { path: string }) {
  const { user } = useAuth(); const { profile } = useProfile();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  if (!user) return <Link to="/signin" className="make-btn make-btn-primary">Sign in</Link>;
  const item = 'block w-full text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800';
  return (
    <div className="relative" onKeyDown={e => e.key === 'Escape' && setOpen(false)}>
      <button aria-label="Account menu" aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-full block"><Avatar /></button>
      {open && <>
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
        <div className="make-card absolute right-0 mt-2 w-60 p-2 z-50 shadow-lg">
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 mb-1"><b className="block truncate">{profile.name}</b><span className="block text-xs text-slate-500 truncate">{user.email}</span></div>
          <Link to="/profile" className={item}>Profile and settings</Link>
          <Link to="/dashboard" className={item}>My websites</Link>
          <button className={`${item} flex items-center gap-2`} onClick={() => { setOpen(false); signOutUser(); go('/'); }}><LogOut className="h-4 w-4" />Sign out</button>
        </div>
      </>}
    </div>
  );
}

function Shell({ path }: { path: string }) {
  const Page = ROUTES[path];
  const column = (title: string, links: [string, string][]) => (
    <div><h4 className="font-bold text-sm">{title}</h4><ul className="mt-3 space-y-2 text-sm text-slate-500">
      {links.map(([to, l]) => <li key={to}>{to.startsWith('http') ? <a href={to} className="hover:text-indigo-600">{l}</a> : <Link to={to} className="hover:text-indigo-600">{l}</Link>}</li>)}</ul></div>);
  const tabs = [['', 'Home', HomeIcon], ['create', 'Create', PlusCircle], ['dashboard', 'My sites', LayoutGrid], ['profile', 'Profile', User]] as const;
  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-950/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-2">
          <Link to="/" className="mr-auto md:mr-4"><Logo className="h-8 w-8" /></Link>
          <nav className="hidden md:flex gap-1 mr-auto">{NAV.map(([to, l]) => <Link key={to} to={to} className={`make-btn make-btn-ghost ${'/' + path === to ? '!text-indigo-600 dark:!text-indigo-300' : ''}`}>{l}</Link>)}</nav>
          <div className="hidden sm:block"><ThemeToggle /></div>
          <AccountMenu path={path} />
        </div>
      </header>
      <main className="flex-1"><ErrorBoundary key={path}><Page /></ErrorBoundary></main>
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pb-20 md:pb-0">
        <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1"><Logo className="h-8 w-8" /><p className="text-sm text-slate-500 mt-3">Describe a website and publish it to your own link.</p><div className="mt-3 sm:hidden"><ThemeToggle /></div></div>
          {column('Product', [['/create', 'Create'], ['/templates', 'Ideas'], ['/dashboard', 'My websites'], ['/profile', 'Profile']])}
          {column('Support', [['/help', 'Help'], ['/about', 'About'], ['/privacy', 'Privacy'], ['/terms', 'Terms']])}
          {column('Make family', [['https://maketools.web.app', 'All Make tools'], ['https://makeai.web.app', 'MakeAI'], ['https://makeqr.web.app', 'MakeQR'], ['https://maketransfer.web.app', 'MakeTransfer']])}
        </div>
        <p className="text-center text-xs text-slate-500 pb-6">© {new Date().getFullYear()} Make · Part of the Make family</p>
      </footer>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-4 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {tabs.map(([to, l, Icon]) => <Link key={to} to={'/' + to} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${path === to ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500'}`}><Icon className="h-5 w-5" />{l}</Link>)}
      </nav>
    </div>
  );
}

export default function App() {
  const path = useLocation().split('?')[0].replace(/^\/+|\/+$/g, '');
  // Published websites stand alone: no header, menu or footer
  if (!ROUTES[path]) return <ErrorBoundary key={path}><Published slug={path} /></ErrorBoundary>;
  return <ProfileProvider><Shell path={path} /></ProfileProvider>;
}
