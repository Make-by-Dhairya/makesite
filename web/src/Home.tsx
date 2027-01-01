import { Globe, KeyRound, Paperclip, MousePointerClick, ShieldCheck, Sparkles } from 'lucide-react';
import { IDEAS } from './ideas';
import { Link } from './router';

const FEATURES = [
  [Sparkles, 'Built by Gemini', 'Describe your idea and get a complete, mobile friendly website.'],
  [MousePointerClick, 'Edit by hand', 'Tap to change text, pictures and icons. Drag blocks to move them.'],
  [Paperclip, 'Use your files', 'Add PDFs, documents and pictures, and they shape the content.'],
  [Globe, 'Your own link', 'Publish in one tap and update it whenever you like.'],
  [KeyRound, 'Your own key', 'Your Gemini key stays in your browser. We never receive it.'],
  [ShieldCheck, 'Kept separate', 'Each published website runs sealed off from your account.'],
] as const;
const FAQ = [
  ['Is it free?', 'MakeSite does not charge you. Gemini usage counts against your own Google key and its limits.'],
  ['Can I change a website after publishing?', 'Yes. Open My websites, choose Edit, then publish your changes.'],
  ['Can visitors sign in or pay on my website?', 'No. Published websites cannot take passwords, payments or other data.'],
];
const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-center mb-8">{children}</h2>;

export function IdeaGrid() {
  return <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">{IDEAS.map(i => (
    <Link key={i.id} to={`/create?idea=${i.id}`} className="make-card p-4 block hover:border-indigo-400 transition-colors">
      <span className="text-2xl">{i.emoji}</span><b className="block mt-2">{i.title}</b><span className="block text-sm text-slate-500 mt-1 line-clamp-2">{i.prompt}</span>
    </Link>))}</div>;
}

export function Home() {
  return (
    <>
      <section className="make-gradient-soft border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-14 sm:py-24 grid lg:grid-cols-2 gap-10 items-center">
          <div className="text-center lg:text-left">
            <span className="make-chip">Part of the Make family</span>
            <h1 className="mt-4 text-4xl sm:text-6xl font-extrabold tracking-tight">Describe it. <span className="make-gradient-text">Publish it.</span></h1>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">Turn an idea into a real website with its own link, then fine tune every detail yourself.</p>
            <div className="mt-7 flex flex-wrap gap-3 justify-center lg:justify-start">
              <Link to="/create" className="make-btn make-btn-gradient !h-12 !px-6">Create a website</Link>
              <Link to="/templates" className="make-btn make-btn-secondary !h-12 !px-6">Browse ideas</Link>
            </div>
          </div>
          <div className="make-card overflow-hidden shadow-xl" aria-hidden="true">
            <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-200 dark:border-slate-800">
              {['bg-rose-400', 'bg-amber-400', 'bg-emerald-400'].map(c => <i key={c} className={`h-2.5 w-2.5 rounded-full ${c}`} />)}
              <span className="ml-2 font-mono text-xs text-slate-500 truncate">makesites.web.app/thecodingwebsite</span>
            </div>
            <div className="p-5 space-y-3">
              <div className="h-24 rounded-xl make-gradient" />
              <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-700" /><div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
              <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map(n => <div key={n} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>
            </div>
          </div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-4 py-14"><H2>Everything you need</H2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{FEATURES.map(([Icon, h, t]) => (
          <div key={h} className="make-card p-5"><Icon className="h-6 w-6 text-indigo-600 dark:text-indigo-300" /><b className="block mt-3">{h}</b><p className="text-sm text-slate-500 mt-1">{t}</p></div>))}</div>
      </section>
      <section className="max-w-6xl mx-auto px-4 pb-14"><H2>Three steps</H2>
        <ol className="grid sm:grid-cols-3 gap-3">{[['Add your key', 'Copy a Gemini API key from Google AI Studio.'], ['Describe it', 'Say what you want and attach any files.'], ['Publish', 'Pick a name and share your link.']].map(([h, t], n) => (
          <li key={h} className="make-card p-5"><span className="h-8 w-8 rounded-full make-gradient text-white grid place-items-center font-bold">{n + 1}</span><b className="block mt-3">{h}</b><p className="text-sm text-slate-500 mt-1">{t}</p></li>))}</ol>
      </section>
      <section className="max-w-6xl mx-auto px-4 pb-14"><H2>Start from an idea</H2><IdeaGrid /></section>
      <section className="max-w-3xl mx-auto px-4 pb-14"><H2>Questions</H2>
        <div className="space-y-2">{FAQ.map(([q, a]) => <details key={q} className="make-card p-4"><summary className="font-bold cursor-pointer">{q}</summary><p className="text-sm text-slate-500 mt-2">{a}</p></details>)}</div>
      </section>
    </>
  );
}
