import { ComponentType } from 'react';
import { useAuth } from './auth';
import { ErrorBoundary } from './ErrorBoundary';
import { signOutUser } from './firebase';
import { GoogleButton } from './GoogleButton';
import { Logo } from './logo';
import { CreatePage, Dashboard, Help, Home, Privacy, Terms } from './pages';
import { Published } from './Published';
import { Link, useLocation } from './router';
import { ThemeToggle } from './theme';

const SignIn = () => { const { user } = useAuth(); return <div className="max-w-xs mx-auto px-4 py-12 text-center">{user ? <Link to="/dashboard" className="make-btn make-btn-primary">Go to my websites</Link> : <GoogleButton />}</div>; };
const ROUTES: Record<string, ComponentType> = { '': Home, create: CreatePage, dashboard: Dashboard, signin: SignIn, help: Help, privacy: Privacy, terms: Terms };

export default function App() {
  const { user } = useAuth();
  const path = useLocation().split('?')[0].replace(/^\/+|\/+$/g, '');
  const Page = ROUTES[path];
  if (!Page) return <ErrorBoundary key={path}><Published slug={path} /></ErrorBoundary>;
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-5xl mx-auto px-3 min-h-14 py-2 flex flex-wrap items-center gap-1.5">
          <Link to="/" className="mr-auto"><Logo className="h-8 w-8" /></Link>
          <nav className="order-last w-full flex justify-center sm:order-none sm:w-auto">
            <Link to="/create" className="make-btn make-btn-ghost">Create</Link>
            <Link to="/dashboard" className="make-btn make-btn-ghost">My sites</Link>
          </nav>
          <ThemeToggle />
          {user ? <button className="make-btn make-btn-secondary" onClick={() => signOutUser()}>Sign out</button> : <Link to="/signin" className="make-btn make-btn-primary">Sign in</Link>}
        </div>
      </header>
      <main className="flex-1"><ErrorBoundary key={path}><Page /></ErrorBoundary></main>
      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 px-4 flex flex-wrap justify-center gap-4 text-sm text-slate-500">
        <Link to="/help">Help</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><a href="https://maketools.web.app">More Make tools</a><span>Part of the Make family</span>
      </footer>
    </div>
  );
}
