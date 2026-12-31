import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, CornerLeftUp, ImagePlus, Trash2 } from 'lucide-react';
// @ts-ignore plain JavaScript, tested in the browser
import * as ed from './editor.js';
import { shrinkImage } from './files';
import { frameDoc, SANDBOX } from './frame';

export function Editor({ html, onChange }: { html: string; onChange: (html: string) => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const doc = useRef<Document>(null as any); const emitted = useRef<string | null>(null);
  const state = useRef<{ sel: string | null; scroll: number }>({ sel: null, scroll: 0 });
  const [view, setView] = useState(''); const [sel, setSel] = useState<string | null>(null); const [err, setErr] = useState('');

  const redraw = useCallback(() => setView(frameDoc(ed.editView(doc.current, state.current)) + `<!--${Math.random()}-->`), []);
  const emit = useCallback(() => { emitted.current = ed.serialize(doc.current); onChange(emitted.current!); }, [onChange]);
  // Reload only when the website changed somewhere else (first open, undo, Gemini)
  useEffect(() => {
    if (html === emitted.current) return;
    doc.current = ed.parse(html); ed.mark(doc.current); emitted.current = html;
    state.current.sel = null; setSel(null); redraw();
  }, [html, redraw]);

  /** After a change to the page's structure: renumber, keep `el` selected, save and redraw. */
  const commit = useCallback((el: Element | null) => {
    ed.mark(doc.current);
    state.current.sel = el?.getAttribute('data-ms-id') ?? null; setSel(state.current.sel);
    emit(); redraw();
  }, [emit, redraw]);

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.data?.ms !== 1) return;
      const m = e.data, el = ed.find(doc.current, m.id);
      if (m.type === 'scroll') state.current.scroll = m.y;
      if (m.type === 'select') { state.current.sel = m.id; setSel(m.id); }
      if (m.type === 'text' && el) { el.innerHTML = ed.cleanInner(doc.current, String(m.html)); ed.mark(doc.current); emit(); }
      if (m.type === 'move' && ed.move(el, ed.find(doc.current, m.target), m.after)) commit(el);
    };
    addEventListener('message', on); return () => removeEventListener('message', on);
  }, [commit, emit]);

  const el: HTMLElement | null = view ? ed.find(doc.current, sel) : null;
  const tag = el?.tagName.toLowerCase();
  const style = (prop: string, value: string) => { el!.style.setProperty(prop, value, 'important'); commit(el); };
  const btn = 'make-btn make-btn-secondary !px-2.5';

  async function picture(file: File | undefined, replace: boolean) {
    if (!file) return; setErr('');
    try {
      const url = await shrinkImage(file);
      const target: any = ed.find(doc.current, state.current.sel);
      if (replace && target) { target.setAttribute('src', url); target.removeAttribute('srcset'); target.closest('picture')?.querySelectorAll('source').forEach((s: Element) => s.remove()); commit(target); }
      else commit(ed.addBlock(doc.current, target, 'image', url));
    } catch (e: any) { setErr(e.message); }
  }
  const upload = (label: string, replace: boolean) => (
    <label className={`${btn} cursor-pointer`}><ImagePlus className="h-4 w-4" />{label}
      <input type="file" accept="image/*" className="sr-only" onChange={e => { picture(e.target.files?.[0], replace); e.target.value = ''; }} /></label>
  );

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">Tap anything to select it. Type to change text. Drag ☰ to move it.</p>
      <div className="make-card overflow-hidden bg-white">
        <iframe ref={frame} title="Editor" sandbox={SANDBOX} srcDoc={view} className="w-full h-[28rem] lg:h-[36rem] border-0" />
      </div>
      <div className="make-card p-3 space-y-3">
        {el ? <>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="make-chip">{tag}</span>
            <button className={btn} onClick={() => { const p = el.parentElement?.closest('[data-ms-id]'); if (p) { state.current.sel = p.getAttribute('data-ms-id'); setSel(state.current.sel); redraw(); } }}><CornerLeftUp className="h-4 w-4" />Whole block</button>
            <button aria-label="Move up" className={btn} onClick={() => ed.nudge(el, -1) && commit(el)}><ArrowUp className="h-4 w-4" /></button>
            <button aria-label="Move down" className={btn} onClick={() => ed.nudge(el, 1) && commit(el)}><ArrowDown className="h-4 w-4" /></button>
            <button aria-label="Duplicate" className={btn} onClick={() => commit(ed.duplicate(el))}><Copy className="h-4 w-4" /></button>
            <button aria-label="Delete" className={`${btn} !text-rose-600`} onClick={() => { el.remove(); commit(null); }}><Trash2 className="h-4 w-4" /></button>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <label className="flex items-center gap-1.5">Text colour<input type="color" onChange={e => style('color', e.target.value)} /></label>
            <label className="flex items-center gap-1.5">Background<input type="color" onChange={e => style('background', e.target.value)} /></label>
            {tag === 'img' && upload('Change picture', true)}
          </div>
          {tag === 'a' && <label className="block text-sm">Link goes to
            <input key={sel} className="make-input font-mono mt-1" defaultValue={el.getAttribute('href') || ''} placeholder="#contact or https://…"
              onBlur={e => { const v = e.target.value.trim(); if (/^(#|https:\/\/|mailto:|tel:)/i.test(v) && v !== el.getAttribute('href')) { el.setAttribute('href', v); commit(el); } }} /></label>}
          {(tag === 'svg' || (el.textContent!.trim().length <= 4 && !el.children.length && tag !== 'img')) && (
            <div><p className="text-sm mb-1">Change icon</p><div className="flex flex-wrap gap-1">
              {Object.entries(ed.ICONS as Record<string, string>).map(([name, path]) => (
                <button key={name} aria-label={name} className={btn} onClick={() => commit(ed.setIcon(doc.current, el, name))}>
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: path }} />
                </button>))}
            </div></div>)}
        </> : <p className="text-sm text-slate-500">Nothing selected.</p>}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-200 dark:border-slate-800 pt-3">
          <span className="text-sm font-bold">Add</span>
          {(['heading', 'text', 'button'] as const).map(k => <button key={k} className={btn} onClick={() => commit(ed.addBlock(doc.current, ed.find(doc.current, state.current.sel), k))}>{k[0].toUpperCase() + k.slice(1)}</button>)}
          {upload('Picture', false)}
        </div>
        {err && <p role="alert" className="text-sm text-rose-600">{err}</p>}
      </div>
    </div>
  );
}
