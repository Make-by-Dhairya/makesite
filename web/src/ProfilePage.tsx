import { useEffect, useState } from 'react';
import { Camera, LogOut } from 'lucide-react';
import { api } from './api';
import { useAuth } from './auth';
import { shrinkImage } from './files';
import { signOutUser } from './firebase';
import { GoogleButton } from './GoogleButton';
import { readKey, storeKey, testKey } from './key';
import { Avatar, Profile, useProfile } from './profile';
import { go, Link } from './router';
import { ThemeToggle } from './theme';

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="make-card p-5"><h2 className="font-extrabold mb-3">{title}</h2>{children}</section>;
const Note = ({ msg }: { msg: { ok?: string; err?: string } }) => msg.ok || msg.err ? <p role="status" className={`text-sm mt-2 ${msg.err ? 'text-rose-600' : 'text-emerald-600'}`}>{msg.err || msg.ok}</p> : null;

export function ProfilePage() {
  const { user, loading } = useAuth(); const { profile, maxSites, save } = useProfile();
  const [form, setForm] = useState<Profile>(profile); const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok?: string; err?: string }>({});
  const [key, setKey] = useState(readKey); const [keyMsg, setKeyMsg] = useState<{ ok?: string; err?: string }>({});
  const [count, setCount] = useState<number | null>(null);
  const [word, setWord] = useState(''); const [delMsg, setDelMsg] = useState<{ ok?: string; err?: string }>({});

  useEffect(() => { if (!dirty) setForm(profile); }, [profile.name, profile.bio, profile.photo, dirty]);
  useEffect(() => { if (user) api<{ sites: unknown[] }>('/api/my/sites').then(d => setCount(d.sites.length)).catch(() => {}); }, [user]);
  const edit = (p: Partial<Profile>) => { setForm(f => ({ ...f, ...p })); setDirty(true); setMsg({}); };

  async function photo(file?: File) {
    if (!file) return;
    try { edit({ photo: await shrinkImage(file, 192) }); } catch (e: any) { setMsg({ err: e.message }); }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg({});
    // A Google photo is only a web address; it stays as the default and is not stored again.
    try { await save({ ...form, photo: form.photo.startsWith('data:') ? form.photo : '' }); setDirty(false); setMsg({ ok: 'Profile saved.' }); }
    catch (e: any) { setMsg({ err: e.message }); }
    setBusy(false);
  }
  async function saveKey() {
    setKeyMsg({});
    try { await testKey(key); storeKey(key.trim()); setKeyMsg({ ok: 'Key works and is saved on this device.' }); }
    catch (e: any) { setKeyMsg({ err: e.message }); }
  }
  async function wipe() {
    setDelMsg({});
    try { await api('/api/me', { method: 'DELETE' }); storeKey(''); await signOutUser(); go('/'); }
    catch (e: any) { setDelMsg({ err: e.message }); }
  }

  if (loading) return <p className="text-center py-20">Loading…</p>;
  if (!user) return <div className="max-w-xs mx-auto px-4 py-16 text-center"><h1 className="text-xl font-extrabold mb-4">Sign in to see your profile</h1><GoogleButton /></div>;
  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
      <div className="make-card p-5 make-gradient-soft flex flex-wrap items-center gap-4">
        <Avatar className="h-16 w-16 text-2xl" />
        <div className="min-w-0 flex-1"><h1 className="text-xl font-extrabold truncate">{profile.name}</h1><p className="text-sm text-slate-500 truncate">{user.email}</p>{profile.bio && <p className="text-sm mt-1 break-words">{profile.bio}</p>}</div>
        <Link to="/dashboard" className="make-btn make-btn-secondary">{count === null ? 'My websites' : `${count} of ${maxSites} websites`}</Link>
      </div>
      <Card title="Edit profile">
        <form onSubmit={submit} className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <label className="make-btn make-btn-secondary cursor-pointer"><Camera className="h-4 w-4" />Change photo<input type="file" accept="image/*" className="sr-only" onChange={e => { photo(e.target.files?.[0]); e.target.value = ''; }} /></label>
            {form.photo.startsWith('data:') && <><img src={form.photo} alt="New photo" className="h-10 w-10 rounded-full object-cover" /><button type="button" className="make-btn make-btn-ghost" onClick={() => edit({ photo: '' })}>Remove</button></>}
          </div>
          <label className="block text-sm font-bold">Name<input className="make-input mt-1 font-normal" maxLength={50} value={form.name} onChange={e => edit({ name: e.target.value })} /></label>
          <label className="block text-sm font-bold">About you<textarea className="make-input !h-20 py-2 mt-1 font-normal" maxLength={200} value={form.bio} onChange={e => edit({ bio: e.target.value })} /></label>
          <button className="make-btn make-btn-primary" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save profile'}</button>
          <Note msg={msg} />
        </form>
      </Card>
      <Card title="Gemini API key">
        <input type="password" autoComplete="off" aria-label="Gemini API key" className="make-input font-mono" value={key} placeholder="Paste your key" onChange={e => { setKey(e.target.value); setKeyMsg({}); }} />
        <div className="flex flex-wrap gap-2 mt-2">
          <button className="make-btn make-btn-primary" disabled={!key.trim()} onClick={saveKey}>Test and save</button>
          <button className="make-btn make-btn-secondary" disabled={!key} onClick={() => { storeKey(''); setKey(''); setKeyMsg({ ok: 'Key removed from this device.' }); }}>Remove</button>
        </div>
        <Note msg={keyMsg} />
        <p className="text-xs text-slate-500 mt-2">Kept only in this browser. Get one from <a className="underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.</p>
      </Card>
      <Card title="Preferences">
        <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm">Appearance</span><ThemeToggle /></div>
        <button className="make-btn make-btn-secondary mt-3" onClick={() => { signOutUser(); go('/'); }}><LogOut className="h-4 w-4" />Sign out</button>
      </Card>
      <Card title="Delete my MakeSite data">
        <p className="text-sm text-slate-500">This permanently deletes all your websites and your MakeSite profile. Your Google sign-in and other Make apps are not affected.</p>
        <div className="flex flex-wrap gap-2 mt-3">
          <input className="make-input !w-40" aria-label="Type DELETE to confirm" placeholder="Type DELETE" value={word} onChange={e => setWord(e.target.value)} />
          <button className="make-btn bg-rose-600 text-white" disabled={word !== 'DELETE'} onClick={wipe}>Delete everything</button>
        </div>
        <Note msg={delMsg} />
      </Card>
    </div>
  );
}
