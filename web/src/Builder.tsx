import { useState } from 'react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { api, slugify } from './api';
import { useAuth } from './auth';
import { frameDoc, SANDBOX } from './frame';
import { generateSite } from './gemini';
import { GoogleButton } from './GoogleButton';
import { Link } from './router';

export type SiteData = { slug: string; title: string; prompt: string; html: string };
const KEY = 'makesite_gemini_key';
const readKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };

export function Builder({ edit }: { edit?: SiteData }) {
  const { user } = useAuth();
  const [key, setKey] = useState(readKey); const [remember, setRemember] = useState(() => !!readKey());
  const [title, setTitle] = useState(edit?.title || ''); const [slug, setSlug] = useState(edit?.slug || ''); const [touched, setTouched] = useState(!!edit);
  const [prompt, setPrompt] = useState(''); const [made, setMade] = useState(edit?.prompt || ''); const [html, setHtml] = useState(edit?.html || '');
  const [busy, setBusy] = useState<'' | 'make' | 'publish'>(''); const [err, setErr] = useState(''); const [live, setLive] = useState('');

  const keep = (k: string, on: boolean) => { try { on && k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); } catch {} };

  async function make() {
    setErr(''); setLive('');
    if (!key.trim()) return setErr('Add your Gemini API key first.');
    if (!title.trim()) return setErr('Name your website.');
    if (!prompt.trim()) return setErr(html ? 'Describe what to change.' : 'Describe your website.');
    setBusy('make');
    try {
      setHtml(await generateSite({ key, title, prompt, current: html || undefined }));
      setMade(m => m || prompt); setPrompt('');
    } catch (e: any) { setErr(e.message); }
    setBusy('');
  }
  async function publish() {
    setErr(''); setBusy('publish');
    try {
      const body = { title, prompt: made, html, slug };
      if (edit || live) await api(`/api/sites/${slug}`, { method: 'PUT', body });
      else await api('/api/sites', { method: 'POST', body });
      setLive(slug);
    } catch (e: any) { setErr(e.message); }
    setBusy('');
  }
  const locked = !!edit || !!live;
  const label = 'block text-sm font-bold mb-1.5';

  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="space-y-4">
        <div className="make-card p-4">
          <label className={label} htmlFor="key">Your Gemini API key</label>
          <input id="key" type="password" autoComplete="off" className="make-input font-mono" value={key} placeholder="Paste your key"
            onChange={e => { setKey(e.target.value); keep(e.target.value, remember); }} />
          <label className="flex items-center gap-2 text-sm mt-2"><input type="checkbox" checked={remember} onChange={e => { setRemember(e.target.checked); keep(key, e.target.checked); }} />Remember on this device</label>
          <p className="text-xs text-slate-500 mt-2">Get a key from <a className="text-indigo-600 dark:text-indigo-300 underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>. It goes only to Google, never to our server.</p>
        </div>
        <div className="make-card p-4 space-y-3">
          <div><label className={label} htmlFor="title">Website name</label>
            <input id="title" className="make-input" maxLength={60} value={title} placeholder="The coding website"
              onChange={e => { setTitle(e.target.value); if (!touched) setSlug(slugify(e.target.value)); }} /></div>
          <div><label className={label} htmlFor="slug">Link</label>
            <div className="flex items-center gap-1"><span className="font-mono text-xs text-slate-500">{location.host}/</span>
              <input id="slug" className="make-input font-mono" value={slug} disabled={locked} onChange={e => { setTouched(true); setSlug(slugify(e.target.value)); }} /></div></div>
          <div><label className={label} htmlFor="prompt">{html ? 'What should change?' : 'Describe your website'}</label>
            <textarea id="prompt" className="make-input !h-36 py-2" maxLength={4000} value={prompt} onChange={e => setPrompt(e.target.value)}
              placeholder={html ? 'Make the header dark and add a section about Python' : 'A website that teaches coding to beginners, with lessons, a quiz and a dark theme'} /></div>
          <button className="make-btn make-btn-gradient w-full" disabled={!!busy} onClick={make}><Sparkles className="h-4 w-4" />{busy === 'make' ? 'Gemini is building it…' : html ? 'Update website' : 'Create website'}</button>
        </div>
        {err && <p role="alert" className="text-sm text-rose-600">{err}</p>}
      </div>
      <div className="space-y-3">
        <div className="make-card overflow-hidden bg-white">
          {html ? <iframe title="Preview" sandbox={SANDBOX} srcDoc={frameDoc(html)} className="w-full h-[28rem] lg:h-[36rem] border-0" />
                : <p className="h-64 grid place-items-center text-sm text-slate-500">Your preview appears here.</p>}
        </div>
        {html && (user
          ? <button className="make-btn make-btn-primary w-full" disabled={!!busy || slug.length < 3} onClick={publish}>{busy === 'publish' ? 'Publishing…' : locked ? 'Publish changes' : 'Publish website'}</button>
          : <GoogleButton label="Sign in to publish" />)}
        {live && <div className="make-card p-4 text-sm"><b>Your website is live.</b>
          <Link to={`/${live}`} className="mt-1 flex items-center gap-1 font-mono text-indigo-600 dark:text-indigo-300 break-all">{location.host}/{live}<ExternalLink className="h-4 w-4 shrink-0" /></Link></div>}
      </div>
    </div>
  );
}
