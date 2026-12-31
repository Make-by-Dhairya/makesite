// Pictures arrive inside the HTML as data: URLs. A Firestore document holds only 1 MiB, so each picture is kept in its own
// document (sites/{slug}/assets/{id}) and the HTML holds "ms-asset:{id}" until it is served again.
import crypto from 'node:crypto';

const DATA = /data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]{2000,}={0,2}/g;
export const MAX_ASSET = 900_000, MAX_ASSETS = 20, MAX_TOTAL = 4_000_000;

export function splitAssets(html) {
  const assets = new Map();
  const out = html.replace(DATA, url => {
    const id = crypto.createHash('sha256').update(url).digest('hex').slice(0, 24);
    assets.set(id, url); return 'ms-asset:' + id;
  });
  return { html: out, assets };
}
export const assetIds = html => [...new Set([...html.matchAll(/ms-asset:([a-f0-9]{24})/g)].map(m => m[1]))];
export const joinAssets = (html, assets) => html.replace(/ms-asset:([a-f0-9]{24})/g, (all, id) => assets.get(id) || all);
