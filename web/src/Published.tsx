import { useEffect, useState } from 'react';
import { addressRefresh, api } from './api';
import { frameDoc, SANDBOX } from './frame';
import { Link } from './router';

export function Published({ slug }: { slug: string }) {
  const [site, setSite] = useState<{ title: string; html: string } | null>(null);
  const [err, setErr] = useState(''); const [reported, setReported] = useState(false);
  useEffect(() => {
    let gone = false;
    const load = () => api<{ title: string; html: string }>(`/api/sites/${encodeURIComponent(slug)}`).then(s => { if (!gone) { setSite(s); setErr(''); document.title = s.title; } });
    // If the first try fails and the server turns out to have moved, try once more at the new address.
    load().catch(async e => { if (await addressRefresh) await load(); else throw e; }).catch(e => { if (!gone) setErr(e.message); });
    return () => { gone = true; document.title = 'MakeSite'; };
  }, [slug]);
  if (!site) return (
    <div className="min-h-screen grid place-items-center p-6 text-center">
      <div><p className="text-slate-500">{err || 'Loading… the first visit can take a minute.'}</p>{err && <Link to="/" className="make-btn make-btn-primary mt-4">Go to MakeSite</Link>}</div>
    </div>
  );
  return (
    <div className="fixed inset-0 flex flex-col bg-white">
      <iframe title={site.title} sandbox={SANDBOX} srcDoc={frameDoc(site.html)} className="flex-1 w-full border-0" />
      <div className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs bg-slate-100 text-slate-500 dark:bg-slate-900 dark:text-slate-400" style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}>
        <a href="/" className="font-semibold">Made with MakeSite</a>
        <button disabled={reported} onClick={() => { api(`/api/sites/${slug}/report`, { method: 'POST' }).then(() => setReported(true)).catch(() => {}); }}>{reported ? 'Reported' : 'Report'}</button>
      </div>
    </div>
  );
}
