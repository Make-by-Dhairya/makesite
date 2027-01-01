// The Gemini key is kept only in this browser, and only if the maker asks.
const KEY = 'makesite_gemini_key';
export const readKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const storeKey = (k: string) => { try { k ? localStorage.setItem(KEY, k) : localStorage.removeItem(KEY); } catch {} };
export async function testKey(k: string) {
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': k.trim() } }).catch(() => null);
  if (!r) throw new Error('Could not reach Google. Check your internet connection.');
  if (!r.ok) throw new Error('Google rejected that API key.');
}
