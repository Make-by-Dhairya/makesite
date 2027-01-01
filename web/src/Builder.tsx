import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, Paperclip, Sparkles, Undo2, X } from 'lucide-react';
import { api, slugify } from './api';
import { useAuth } from './auth';
import { Editor } from './Editor';
import { ACCEPT, MAX_FILES, MAX_SEND, readFile } from './files';
import { frameDoc, SANDBOX } from './frame';
import { generateSite, SiteFile } from './gemini';
import { GoogleButton } from './GoogleButton';
import { IDEAS } from './ideas';
import { readKey, storeKey } from './key';
import { Link } from './router';

export type SiteData = { slug: string; title: string; prompt: string; html: string };

export function Builder({ edit }: { edit?: SiteData }) {
  const { user } = useAuth();
  const [key, setKey] = useState(readKey); const [remember, setRemember] = useState(() => !!readKey());
  const [title, setTitle] = useState(edit?.title || ''); const [slug, setSlug] = useState(edit?.slug || ''); const [touched, setTouched] = useState(!!edit);
  // Arriving from an idea card fills in the description
  const [prompt, setPrompt] = useState(() => (!edit && IDEAS.find(i => i.id === new URLSearchParams(location.search).get('idea'))?.prompt) || ''); const [made, setMade] = useState(edit?.prompt || ''); const [html, setHtml] = useState(edit?.html || '');
  const [files, setFiles] = useState<SiteFile[]>([]); const [reading, setReading] = useState(false);
  const [tab, setTab] = useState<'preview' | 'edit'>('preview'); const [past, setPast] = useState<string[]>([]);
  const [published, setPublished] = useState(edit?.slug || '');   // stays set, so later publishes update this website
  const [saved, setSaved] = useState(edit?.html || ''); const [mine, setMine] = useState(false);
  const last = useRef(0);

  /** Every change goes through here so it can be undone. Fast typing counts as one step. */
  const change = useCallback((next: string) => {
    setHtml(prev => {
      if (prev && prev !== next && Date.now() - last.current > 1500) setPast(p => [...p.slice(-29), prev]);
      last.current = Date.now(); return next;
    });
  }, []);
  const undo = () => { last.current = 0; setHtml(past[past.length - 1]); setPast(past.slice(0, -1)); };
  const unsaved = !!html && html !== saved;
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener('beforeunload', warn); return () => removeEventListener('beforeunload', warn);
  }, [unsaved]);

  async function attach(list: FileList | null) {
    if (!list?.length) return; setErr(''); setReading(true);
    let next = files;
    try {
      for (const f of Array.from(list)) {
        if (next.length >= MAX_FILES) throw new Error(`Attach up to ${MAX_FILES} files.`);
        const read = await readFile(f);
        if (next.reduce((n, x) => n + x.size, read.size) > MAX_SEND) throw new Error('These files are too large together.');
        next = [...next, read]; setFiles(next);
      }
    } catch (e: any) { setErr(e.message); }
    setReading(false);
  }
  const [busy, setBusy] = useState<'' | 'make' | 'publish'>(''); const [err, setErr] = useState(''); const [live, setLive] = useState('');

  const keep = (k: string, on: boolean) => storeKey(on ? k : '');

  async function make() {
    setErr(''); setLive(''); setMine(false);
    if (!key.trim()) return setErr('Add your Gemini API key first.');
    if (!title.trim()) return setErr('Name your website.');
    if (!prompt.trim() && !files.length) return setErr(html ? 'Describe what to change.' : 'Describe your website.');
    setBusy('make');
    try {
      const next = await generateSite({ key, title, prompt, current: html || undefined, files });
      last.current = 0; change(next);
      setMade(m => m || prompt); setPrompt(''); setFiles([]);
    } catch (e: any) { setErr(e.message); }
    setBusy('');
  }
  async function publish(replace = false) {
    setErr(''); setMine(false); setBusy('publish');
    try {
      const body = { title, prompt: made, html, slug };
      if (published === slug || replace) await api(`/api/sites/${slug}`, { method: 'PUT', body });
      else await api('/api/sites', { method: 'POST', body });
      setPublished(slug); setSaved(html); setLive(slug);
    } catch (e: any) { if (e.mine) setMine(true); else setErr(e.message); }
    setBusy('');
  }
  const locked = !!published;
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
          <div>
            <label className="make-btn make-btn-secondary w-full cursor-pointer"><Paperclip className="h-4 w-4" />{reading ? 'Reading…' : 'Add files or pictures'}
              <input type="file" multiple accept={ACCEPT} className="sr-only" disabled={reading} onChange={e => { attach(e.target.files); e.target.value = ''; }} /></label>
            <p className="text-xs text-slate-500 mt-1">PDF, Word, text or pictures. Gemini uses them to write your website.</p>
            {files.map((f, i) => <div key={i} className="flex items-center gap-2 text-sm mt-1"><span className="truncate flex-1">{f.name}</span>
              <button aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, x) => x !== i))}><X className="h-4 w-4" /></button></div>)}
          </div>
          <button className="make-btn make-btn-gradient w-full" disabled={!!busy || reading} onClick={make}><Sparkles className="h-4 w-4" />{busy === 'make' ? 'Gemini is building it…' : html ? 'Update website' : 'Create website'}</button>
        </div>
        {err && <p role="alert" className="text-sm text-rose-600">{err}</p>}
      </div>
      <div className="space-y-3">
        {html && <div className="flex items-center gap-2">
          {(['preview', 'edit'] as const).map(t => <button key={t} className={`make-btn ${tab === t ? 'make-btn-primary' : 'make-btn-secondary'}`} disabled={busy === 'make'} onClick={() => setTab(t)}>{t === 'edit' ? 'Edit by hand' : 'Preview'}</button>)}
          <button className="make-btn make-btn-ghost ml-auto" disabled={!past.length || !!busy} onClick={undo}><Undo2 className="h-4 w-4" />Undo</button>
        </div>}
        {html && tab === 'edit' ? <Editor html={html} onChange={change} /> :
        <div className="make-card overflow-hidden bg-white">
          {html ? <iframe title="Preview" sandbox={SANDBOX} srcDoc={frameDoc(html)} className="w-full h-[28rem] lg:h-[36rem] border-0" />
                : <p className="h-64 grid place-items-center text-sm text-slate-500">Your preview appears here.</p>}
        </div>}
        {html && (user
          ? <button className="make-btn make-btn-primary w-full" disabled={!!busy || slug.length < 3} onClick={() => publish()}>{busy === 'publish' ? 'Publishing…' : locked ? (unsaved ? 'Publish changes' : 'Published') : 'Publish website'}</button>
          : <GoogleButton label="Sign in to publish" />)}
        {mine && <div className="make-card p-4 text-sm" role="alert"><b>You already have a website at this link.</b>
          <div className="flex flex-wrap gap-2 mt-2"><button className="make-btn make-btn-primary" onClick={() => publish(true)}>Replace it with this one</button>
            <Link to={`/dashboard?edit=${slug}`} className="make-btn make-btn-secondary">Open the old one</Link></div></div>}
        {live && !unsaved && <div className="make-card p-4 text-sm"><b>Your website is live.</b>
          <Link to={`/${live}`} className="mt-1 flex items-center gap-1 font-mono text-indigo-600 dark:text-indigo-300 break-all">{location.host}/{live}<ExternalLink className="h-4 w-4 shrink-0" /></Link></div>}
      </div>
    </div>
  );
}
