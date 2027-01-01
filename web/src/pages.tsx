import { useCallback, useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import { api } from './api';
import { useAuth } from './auth';
import { Builder, SiteData } from './Builder';
import { GoogleButton } from './GoogleButton';
import { IdeaGrid } from './Home';
import { Link, useLocation } from './router';

const Page = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="max-w-5xl mx-auto px-4 py-6"><h1 className="text-2xl font-extrabold tracking-tight mb-4">{title}</h1>{children}</div>
);
const Text = ({ title, items }: { title: string; items: string[] }) => (
  <Page title={title}><ul className="list-disc pl-5 space-y-2 max-w-2xl">{items.map(i => <li key={i}>{i}</li>)}</ul></Page>
);

export const CreatePage = () => <Page title="Create a website"><Builder /></Page>;

type Row = { slug: string; title: string; hidden?: boolean; updatedAt?: number };
export function Dashboard() {
  const { user, loading } = useAuth(); const loc = useLocation();
  const editSlug = new URLSearchParams(loc.split('?')[1] || '').get('edit');
  const [rows, setRows] = useState<Row[] | null>(null); const [edit, setEdit] = useState<SiteData | null>(null);
  const [err, setErr] = useState(''); const [confirm, setConfirm] = useState('');
  const [q, setQ] = useState(''); const [copied, setCopied] = useState('');
  const load = useCallback(() => { setErr(''); api<{ sites: Row[] }>('/api/my/sites').then(d => setRows(d.sites)).catch(e => setErr(e.message)); }, []);
  useEffect(() => { setEdit(null); setRows(null); if (!user) return; if (editSlug) api<SiteData>(`/api/sites/${editSlug}/manage`).then(setEdit).catch(e => setErr(e.message)); else load(); }, [user, editSlug, load]);

  if (loading) return <Page title="My websites"><p>Loading…</p></Page>;
  if (!user) return <Page title="My websites"><p className="mb-3">Sign in to see your websites.</p><GoogleButton className="max-w-xs" /></Page>;
  if (editSlug) return <Page title="Edit website">{edit ? <Builder key={edit.slug} edit={edit} /> : <p>{err || 'Loading…'}</p>}</Page>;
  const shown = rows?.filter(r => `${r.title} ${r.slug}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Page title="My websites">
      <div className="flex flex-wrap gap-2 mb-4">
        <input className="make-input flex-1 min-w-40" type="search" aria-label="Search your websites" placeholder="Search your websites" value={q} onChange={e => setQ(e.target.value)} />
        <Link to="/create" className="make-btn make-btn-primary">New website</Link>
      </div>
      {err && <p role="alert" className="text-sm text-rose-600 mb-3">{err}</p>}
      {!rows && !err && <p>Loading…</p>}
      {rows?.length === 0 && <div className="make-card p-10 text-center"><h2 className="font-extrabold">Make your first website</h2><p className="text-sm text-slate-500 mt-1">Start from scratch or from an idea.</p><Link to="/templates" className="make-btn make-btn-gradient mt-4">Browse ideas</Link></div>}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{shown?.map(r => (
        <div key={r.slug} className="make-card overflow-hidden flex flex-col">
          <div className="h-24 make-gradient grid place-items-center text-white text-3xl font-extrabold">{r.title.slice(0, 1).toUpperCase()}</div>
          <div className="p-4 flex-1">
            <div className="font-bold truncate">{r.title}</div>
            <div className="font-mono text-xs text-slate-500 truncate">{location.host}/{r.slug}</div>
            <div className="text-xs text-slate-500 mt-1">{r.hidden ? 'Taken down' : r.updatedAt ? `Updated ${new Date(r.updatedAt).toLocaleDateString()}` : 'Live'}</div>
          </div>
          <div className="flex flex-wrap items-center gap-1 px-3 pb-3">
            {confirm === r.slug ? <>
              <span className="text-sm mr-auto">Delete this website?</span>
              <button className="make-btn make-btn-secondary" onClick={() => setConfirm('')}>No</button>
              <button className="make-btn bg-rose-600 text-white" onClick={() => api(`/api/sites/${r.slug}`, { method: 'DELETE' }).then(load).catch(e => setErr(e.message))}>Yes</button>
            </> : <>
              <Link to={`/dashboard?edit=${r.slug}`} className="make-btn make-btn-primary mr-auto"><Pencil className="h-4 w-4" />Edit</Link>
              <Link to={`/${r.slug}`} className="make-btn make-btn-ghost !px-2.5"><ExternalLink className="h-4 w-4" /><span className="sr-only">Open</span></Link>
              <button aria-label="Copy link" className="make-btn make-btn-ghost !px-2.5" onClick={() => { navigator.clipboard?.writeText(`${location.origin}/${r.slug}`).then(() => setCopied(r.slug)); }}>{copied === r.slug ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</button>
              <button aria-label="Delete" className="make-btn make-btn-ghost !px-2.5" onClick={() => setConfirm(r.slug)}><Trash2 className="h-4 w-4" /></button>
            </>}
          </div>
        </div>))}
      </div>
    </Page>
  );
}
export const Templates = () => <Page title="Ideas to start from"><IdeaGrid /></Page>;
export const About = () => <Text title="About MakeSite" items={[
  'MakeSite turns a description into a website and publishes it at its own link.',
  'It is part of Make, a family of small, fast and friendly tools made by Dhairya Agrawal.',
  'See the other tools at maketools.web.app.']} />;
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
  'If you edit your profile, we store the name, photo and short description you enter.',
  'Deleting a website removes it from MakeSite. The Profile page can delete all your MakeSite data.']} />;
export const Terms = () => <Text title="Terms" items={[
  'You are responsible for what you publish.',
  'No scams, imitation of other people or organisations, adult, hateful or illegal content.',
  'We may take down any website, especially one that is reported.',
  'Gemini can make mistakes. Check your website before sharing it.']} />;
