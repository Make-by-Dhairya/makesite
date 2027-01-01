import { MAX_ASSET, MAX_ASSETS, MAX_TOTAL, splitAssets } from './assets.js';

// Rules for what can be published. Kept apart from server.js so they can be tested without Firebase.
const RESERVED = new Set(['api', 'app', 'create', 'edit', 'dashboard', 'signin', 'signup', 'login', 'help', 'about', 'privacy', 'terms', 'admin', 'new', 'assets', 'static', 'favicon', 'manifest', 'sw', 'faq', 'contact', 'pricing', 'docs', 'templates', 'features', 'profile', 'account']);
export const validSlug = s => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(s) && !RESERVED.has(s);
export const MAX_HTML_BYTES = 700_000;   // a Firestore document holds 1 MiB

export function cleanSite(body = {}) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 4000) : '';
  const html = typeof body.html === 'string' ? body.html.trim() : '';
  if (!title || title.length > 60) return { error: 'Enter a website name (max 60 characters).' };
  if (!/<(!doctype|html|body)/i.test(html)) return { error: 'Create the website before publishing it.' };
  if (Buffer.byteLength(html) > MAX_TOTAL) return { error: 'This website is too large to publish. Remove some pictures.' };
  const split = splitAssets(html);
  if (Buffer.byteLength(split.html) > MAX_HTML_BYTES) return { error: 'This website is too large to publish. Ask for a simpler one.' };
  if (split.assets.size > MAX_ASSETS || [...split.assets.values()].some(a => a.length > MAX_ASSET)) return { error: `Use up to ${MAX_ASSETS} pictures, each under 650 KB.` };
  // A simple guard against fake sign-in and payment pages. It does not catch everything, so sites also have a Report button.
  if (/type\s*=\s*["']?password|autocomplete\s*=\s*["']?cc-/i.test(html)) return { error: 'Websites cannot ask for passwords or card details.' };
  return { title, prompt, html: split.html, assets: split.assets };
}
