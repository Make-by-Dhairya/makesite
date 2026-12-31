// Edit by hand. The website's source is parsed (never run) in this page; a script-free copy is shown in the sandbox,
// and the sandbox reports taps, typing and drags back. Every change is made to the source, so the site's own scripts survive.
const ID = 'data-ms-id';
const INLINE = new Set(['B', 'I', 'EM', 'STRONG', 'SPAN', 'A', 'BR', 'CODE', 'SMALL', 'SUP', 'SUB', 'MARK', 'U', 'S', 'ABBR']);
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT']);

export const ICONS = {
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
  heart: '<path d="M12 20s-8-4.9-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6.1-8 11-8 11z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>', arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  phone: '<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  pin: '<path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>', book: '<path d="M4 5a3 3 0 0 1 3-2h13v16H7a3 3 0 0 0-3 2z"/><path d="M4 21V5"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5"/>', bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  cart: '<path d="M3 4h2l2.5 11h11L21 7H6"/><circle cx="9" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
};

export const parse = html => new DOMParser().parseFromString(html, 'text/html');

/** Number every element that can be picked. The same source always gets the same numbers. */
export function mark(doc) {
  let n = 0;
  doc.body.querySelectorAll('*').forEach(el => {
    el.removeAttribute(ID);
    if (SKIP.has(el.tagName) || el.parentElement.closest('svg')) return;
    el.setAttribute(ID, String(n++));
  });
}
export const find = (doc, id) => id == null ? null : doc.body.querySelector(`[${ID}="${Number(id)}"]`);

export function serialize(doc) {
  const root = doc.documentElement.cloneNode(true);
  root.querySelectorAll(`[${ID}]`).forEach(el => el.removeAttribute(ID));
  return '<!doctype html>\n' + root.outerHTML;
}

export function isText(el) {
  if (el.closest('svg') || ['IMG', 'INPUT', 'SELECT', 'TEXTAREA', 'IFRAME', 'VIDEO'].includes(el.tagName)) return false;
  return [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && [...el.querySelectorAll('*')].every(c => INLINE.has(c.tagName));
}

/** Typed text comes back as HTML. Keep only the formatting tags and their harmless attributes. */
export function cleanInner(doc, html) {
  const box = doc.createElement('template'); box.innerHTML = html;
  box.content.querySelectorAll('*').forEach(el => {
    if (!INLINE.has(el.tagName)) { el.replaceWith(...el.childNodes); return; }
    [...el.attributes].forEach(a => { if (a.name === ID || /^on|contenteditable/i.test(a.name) || /^\s*javascript:/i.test(a.value)) el.removeAttribute(a.name); });
  });
  return box.innerHTML;
}

export function move(el, target, after) {
  if (!el || !target || el === target || el.parentElement !== target.parentElement) return false;
  target.parentElement.insertBefore(el, after ? target.nextSibling : target);
  return true;
}
const sibling = (el, step) => { let s = el; do s = step < 0 ? s.previousElementSibling : s.nextElementSibling; while (s && SKIP.has(s.tagName)); return s; };
export const nudge = (el, step) => { const s = sibling(el, step); return s ? move(el, s, step > 0) : false; };

export function duplicate(el) {
  const copy = el.cloneNode(true);
  copy.removeAttribute('id'); copy.querySelectorAll('[id]').forEach(c => c.removeAttribute('id'));
  el.after(copy); return copy;
}

export function setIcon(doc, el, name) {
  if (!ICONS[name]) return el;
  const size = el.tagName.toLowerCase() === 'svg' ? el : null;
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const attrs = { viewBox: '0 0 24 24', width: size?.getAttribute('width') || '32', height: size?.getAttribute('height') || '32', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
  for (const k of ['class', 'style']) if (size?.getAttribute(k)) svg.setAttribute(k, size.getAttribute(k));
  svg.innerHTML = ICONS[name];
  if (size) el.replaceWith(svg); else el.replaceChildren(svg);
  return svg;
}

export function addBlock(doc, after, kind, src) {
  const el = doc.createElement({ heading: 'h2', text: 'p', button: 'a', image: 'img' }[kind]);
  if (kind === 'heading') el.textContent = 'New heading';
  if (kind === 'text') el.textContent = 'Tap here to write your text.';
  if (kind === 'button') { el.textContent = 'Button'; el.setAttribute('href', '#'); el.setAttribute('style', 'display:inline-block;padding:12px 20px;border-radius:12px;background:#4f46e5;color:#fff;text-decoration:none;font-weight:600'); }
  if (kind === 'image') { el.setAttribute('src', src); el.setAttribute('alt', ''); el.setAttribute('style', 'display:block;max-width:100%;height:auto;margin:16px auto'); }
  if (kind !== 'image' && kind !== 'button') el.setAttribute('style', 'padding:0 16px');
  if (after) after.after(el); else (doc.querySelector('main') || doc.body).append(el);
  return el;
}

// Runs inside the sandbox.
const EDITOR = `(function(){
var ID='data-ms-id',sel=null,handle,line,drop=null,TEXT=window.__msText,start=window.__msState;
function send(m){parent.postMessage(Object.assign({ms:1},m),'*')}
function box(){if(!sel){handle.style.display='none';return}var r=sel.getBoundingClientRect();handle.style.display='block';handle.style.left=Math.max(4,Math.min(innerWidth-48,r.right-40))+'px';handle.style.top=Math.max(4,r.top-42)+'px'}
function pick(el){if(sel){sel.classList.remove('ms-sel');sel.removeAttribute('contenteditable')}sel=el;if(el){el.classList.add('ms-sel');if(TEXT.indexOf(el.getAttribute(ID))>-1)el.setAttribute('contenteditable','true')}box();send({type:'select',id:el?el.getAttribute(ID):null})}
function own(t){var s=t.closest&&t.closest('svg');if(s)t=s;return t.closest&&t.closest('['+ID+']')}
document.addEventListener('click',function(e){if(e.target===handle)return;e.preventDefault();e.stopPropagation();if(sel&&sel.isContentEditable&&sel.contains(e.target))return;var el=own(e.target);pick(el);if(el&&el.isContentEditable)el.focus()},true);
document.addEventListener('submit',function(e){e.preventDefault()},true);
document.addEventListener('input',function(){if(sel&&sel.isContentEditable){var c=sel.cloneNode(true);send({type:'text',id:sel.getAttribute(ID),html:c.innerHTML});box()}});
function init(){
handle=document.createElement('div');handle.textContent='\\u2630';handle.setAttribute('aria-label','Drag to move');handle.className='ms-handle';
line=document.createElement('div');line.className='ms-line';document.documentElement.append(handle,line);
handle.addEventListener('pointerdown',function(e){e.preventDefault();handle.setPointerCapture(e.pointerId);drop=null;sel.style.opacity='.4'});
handle.addEventListener('pointermove',function(e){if(!handle.hasPointerCapture(e.pointerId))return;
if(e.clientY<60)scrollBy(0,-14);else if(e.clientY>innerHeight-60)scrollBy(0,14);
handle.style.visibility='hidden';var t=document.elementFromPoint(e.clientX,e.clientY);handle.style.visibility='';
while(t&&t.parentElement!==sel.parentElement)t=t.parentElement;
if(!t||t===sel||!t.hasAttribute(ID)){drop=null;line.style.display='none';return}
var r=t.getBoundingClientRect(),p=getComputedStyle(t.parentElement),row=(p.display.indexOf('flex')>-1&&p.flexDirection.indexOf('row')===0)||(p.display.indexOf('grid')>-1&&r.width<t.parentElement.clientWidth*.7);
var after=row?e.clientX>r.left+r.width/2:e.clientY>r.top+r.height/2;drop={target:t.getAttribute(ID),after:after};
line.style.display='block';line.style.left=(row?(after?r.right:r.left)-2:r.left)+'px';line.style.top=(row?r.top:(after?r.bottom:r.top)-2)+'px';line.style.width=(row?4:r.width)+'px';line.style.height=(row?r.height:4)+'px'});
function end(){if(sel)sel.style.opacity='';line.style.display='none';if(drop)send({type:'move',id:sel.getAttribute(ID),target:drop.target,after:drop.after});drop=null;box()}
handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',function(){drop=null;end()});
addEventListener('scroll',function(){box();send({type:'scroll',y:scrollY})},{passive:true});
scrollTo(0,start.scroll);if(start.sel!=null){var el=document.querySelector('['+ID+'="'+start.sel+'"]');if(el)pick(el)}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();`;

const STYLE = `html{scroll-behavior:auto!important}*{animation-duration:0s!important;transition:none!important}
.ms-sel{outline:3px solid #6366f1!important;outline-offset:2px}
.ms-handle{position:fixed;z-index:2147483647;display:none;width:40px;height:36px;line-height:36px;text-align:center;border-radius:10px;background:#4f46e5;color:#fff;font:700 18px sans-serif;touch-action:none;cursor:grab;user-select:none;box-shadow:0 4px 12px #0004}
.ms-line{position:fixed;z-index:2147483646;display:none;background:#db2777;border-radius:4px;pointer-events:none}`;

/** The copy shown while editing: the site's inline scripts and handlers are left out so nothing moves under your finger. */
export function editView(doc, state) {
  const root = doc.documentElement.cloneNode(true);
  root.querySelectorAll('script').forEach(s => { if (!s.src && !/tailwind\.config/.test(s.textContent)) s.remove(); });
  root.querySelectorAll('*').forEach(el => [...el.attributes].forEach(a => { if (/^on/i.test(a.name) || a.name === 'contenteditable') el.removeAttribute(a.name); }));
  const texts = [...doc.body.querySelectorAll(`[${ID}]`)].filter(isText).map(el => el.getAttribute(ID));
  const style = doc.createElement('style'); style.textContent = STYLE; root.querySelector('head').append(style);
  const script = doc.createElement('script');
  script.textContent = `window.__msText=${JSON.stringify(texts)};window.__msState=${JSON.stringify({ sel: state.sel == null ? null : String(Number(state.sel)), scroll: Number(state.scroll) || 0 })};${EDITOR}`;
  root.querySelector('body').append(script);
  return '<!doctype html>' + root.outerHTML;
}
