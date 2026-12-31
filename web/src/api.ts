import { createApiBase } from './apiBase';
import { auth } from './firebase';

const storage = (() => { try { return window.localStorage; } catch { return undefined; } })();
const base = createApiBase({ fallback: import.meta.env.VITE_API_BASE_URL, storage, fetchFn: url => fetch(url) });
/** Started when the app loads and never awaited by a request. Resolves true if the server address changed. */
export const addressRefresh = base.refresh();

export async function api<T = any>(path: string, o: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (o.body) headers['Content-Type'] = 'application/json';
  if (auth.currentUser) headers.Authorization = 'Bearer ' + (await auth.currentUser.getIdToken());
  let r: Response;
  try { r = await fetch(base.get() + path, { method: o.method || 'GET', headers, body: o.body ? JSON.stringify(o.body) : undefined }); }
  catch { throw new Error('Cannot reach the server. It may be waking up. Try again in a minute.'); }
  const d = await r.json().catch(() => null);
  if (!r.ok || !d) throw Object.assign(new Error(d?.error || `Request failed (${r.status})`), { mine: !!d?.mine });
  return d as T;
}
/** "The Coding Website" -> "thecodingwebsite" */
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]+/g, '').replace(/^-+|-+$/g, '').slice(0, 40);
