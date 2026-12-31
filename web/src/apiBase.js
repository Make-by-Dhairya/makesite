// The Render server's address can change, so the Make hub is asked for it. The page never waits for that:
// it uses the last saved (or build-time) address at once and refreshes in the background.
export const LOOKUP = 'https://maketools-api.onrender.com/api/site-url/makesites';
export const SAVE_KEY = 'makesite_api_url';

/** Returns a clean address, or '' unless it is https on onrender.com. */
export function cleanUrl(value) {
  try {
    const u = new URL(String(value));
    if (u.protocol !== 'https:' || !u.hostname.endsWith('.onrender.com') || u.username || u.password) return '';
    return (u.origin + u.pathname).replace(/\/+$/, '');
  } catch { return ''; }
}

export function createApiBase({ fallback, storage, fetchFn }) {
  let saved = '';
  try { saved = cleanUrl(storage?.getItem(SAVE_KEY)); } catch {}
  let current = saved || String(fallback || '').replace(/\/+$/, '');
  return {
    get: () => current,
    /** Resolves true if the address changed. Any failure keeps the current one. */
    async refresh() {
      try {
        const r = await fetchFn(LOOKUP);
        if (!r.ok) return false;
        const next = cleanUrl((await r.json())?.url);
        if (!next) return false;
        try { storage?.setItem(SAVE_KEY, next); } catch {}
        const changed = next !== current;
        current = next;
        return changed;
      } catch { return false; }
    },
  };
}
