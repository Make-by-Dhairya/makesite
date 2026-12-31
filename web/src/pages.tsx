import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { api } from './api';
import { useAuth } from './auth';
import { Builder, SiteData } from './Builder';
import { GoogleButton } from './GoogleButton';
import { Link, useLocation } from './router';

const Page = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="max-w-5xl mx-auto px-4 py-6"><h1 className="text-2xl font-extrabold tracking-tight mb-4">{title}</h1>{children}</div>
);
const Text = ({ title, items }: { title: string; items: string[] }) => (
  <Page title={title}><ul className="list-disc pl-5 space-y-2 max-w-2xl">{items.map(i => <li key={i}>{i}</li>)}</ul></Page>
);

export function Home() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center">
      <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Describe it. <span className="make-gradient-text">Publish it.</span></h1>
      <p className="mt-4 text-slate-500">Tell Gemini what you want and get a website at its own link, using your own API key.</p>
      <Link to="/create" className="make-btn make-btn-gradient mt-6">Create a website</Link>
      <div className="grid sm:grid-cols-3 gap-3 mt-12 text-left">
        {[['1. Add your key', 'Copy a Gemini API key from Google AI Studio.'], ['2. Describe it', 'Say what the website is about, then ask for changes.'], ['3. Publish', 'Pick a name and share your link.']].map(([h, t]) =>
          <div key={h} className="make-card p-4"><b>{h}</b><p className="text-sm text-slate-500 mt-1">{t}</p></div>)}
      </div>
    </div>
  );
}
export const CreatePage = () => <Page title="Create a website"><Builder /></Page>;

type Row = { slug: string; title: string; hidden?: boolean };
export function Dashboard() {
  const { user, loading } = useAuth(); const loc = useLocation();
  const editSlug = new URLSearchParams(loc.split('?')[1] || '').get('edit');
  const [rows, setRows] = useState<Row[] | null>(null); const [edit, setEdit] = useState<SiteData | null>(null);
  const [err, setErr] = useState(''); const [confirm, setConfirm] = useState('');
  const load = useCallback(() => { setErr(''); api<{ sites: Row[] }>('/api/my/sites').then(d => setRows(d.sites)).catch(e => setErr(e.message)); }, []);
  useEffect(() => { setEdit(null); setRows(null); if (!user) return; if (editSlug) api<SiteData>(`/api/sites/${editSlug}/manage`).then(setEdit).catch(e => setErr(e.message)); else load(); }, [user, editSlug, load]);

  if (loading) return <Page title="My websites"><p>Loading…</p></Page>;
  if (!user) return <Page title="My websites"><p className="mb-3">Sign in to see your websites.</p><GoogleButton className="max-w-xs" /></Page>;
  if (editSlug) return <Page title="Edit website">{edit ? <Builder key={edit.slug} edit={edit} /> : <p>{err || 'Loading…'}</p>}</Page>;
  return (
    <Page title="My websites">
      {err && <p role="alert" className="text-sm text-rose-600 mb-3">{err}</p>}
      {!rows && !err && <p>Loading…</p>}
      {rows?.length === 0 && <div className="make-card p-8 text-center"><p>No websites yet.</p><Link to="/create" className="make-btn make-btn-primary mt-3">Create one</Link></div>}
      <div className="space-y-3">{rows?.map(r => (
        <div key={r.slug} className="make-card p-3.5 flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-0 basis-40"><div className="font-bold truncate">{r.title}</div><div className="font-mono text-xs text-slate-500 truncate">{location.host}/{r.slug}{r.hidden && ' · taken down'}</div></div>
          {confirm === r.slug ? <>
            <span className="text-sm">Delete?</span>
            <button className="make-btn make-btn-secondary" onClick={() => setConfirm('')}>No</button>
            <button className="make-btn bg-rose-600 text-white" onClick={() => api(`/api/sites/${r.slug}`, { method: 'DELETE' }).then(load).catch(e => setErr(e.message))}>Yes</button>
          </> : <>
            <Link to={`/${r.slug}`} className="make-btn make-btn-ghost"><ExternalLink className="h-4 w-4" /><span className="sr-only">Open</span></Link>
            <Link to={`/dashboard?edit=${r.slug}`} className="make-btn make-btn-secondary"><Pencil className="h-4 w-4" />Edit</Link>
            <button aria-label="Delete" className="make-btn make-btn-ghost" onClick={() => setConfirm(r.slug)}><Trash2 className="h-4 w-4" /></button>
          </>}
        </div>))}
      </div>
    </Page>
  );
}
export const Help = () => <Text title="Help" items={[
  'Get a Gemini API key at aistudio.google.com/apikey and paste it on the Create page.',
  'If your key reaches its limit, wait a while or check your quota in AI Studio.',
  'Use Edit by hand to change text, pictures and icons, or drag blocks to move them. Then tap Publish changes.',
  'Websites are a single page. They cannot send data, take sign-ins or payments, or remember things between visits.',
  'The first visit after a quiet period can take about a minute.']} />;
export const Privacy = () => <Text title="Privacy" items={[
  'Your Gemini API key is used only by your browser to call Google. MakeSite\'s server never receives it. If you tick "Remember on this device", it is saved in this browser.',
  'What you type and the files you attach are sent to Google Gemini under Google\'s terms. MakeSite does not keep the files.',
  'When you publish, we store the website, its name, your first description and your account ID. Published websites are public.',
  'Deleting a website removes it from MakeSite.']} />;
export const Terms = () => <Text title="Terms" items={[
  'You are responsible for what you publish.',
  'No scams, imitation of other people or organisations, adult, hateful or illegal content.',
  'We may take down any website, especially one that is reported.',
  'Gemini can make mistakes. Check your website before sharing it.']} />;
