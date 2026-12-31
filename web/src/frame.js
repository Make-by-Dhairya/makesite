// Published websites are written by AI from a stranger's prompt, so they never run as makesites.web.app itself.
// They run in a sandboxed iframe with no access to sign-ins, saved keys or storage. Keep allow-same-origin OUT of this list.
export const SANDBOX = 'allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox';

const CSP = "default-src 'none'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; style-src 'unsafe-inline' https:; img-src https: data:; font-src https: data:; media-src https: data:; connect-src 'none'; form-action 'none'; base-uri 'none'";

// In a sandbox, storage throws and "#section" links would load MakeSite inside the frame. This fixes both.
const SHIM = `(function(){
['localStorage','sessionStorage'].forEach(function(n){var m=new Map();Object.defineProperty(window,n,{value:{getItem:function(k){return m.has(String(k))?m.get(String(k)):null},setItem:function(k,v){m.set(String(k),String(v))},removeItem:function(k){m.delete(String(k))},clear:function(){m.clear()},key:function(i){return Array.from(m.keys())[i]||null},get length(){return m.size}}})});
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href^="#"]');if(!a)return;e.preventDefault();var id=a.getAttribute('href').slice(1),t=id&&document.getElementById(id);if(t)t.scrollIntoView({behavior:'smooth'});else window.scrollTo(0,0)});
})();`;

export function frameDoc(html) {
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><script>${SHIM}</script>` + html.replace(/^\s*<!doctype[^>]*>/i, '');
}
