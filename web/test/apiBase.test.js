import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanUrl, createApiBase, SAVE_KEY } from '../src/apiBase.js';

const store = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const reply = body => async () => ({ ok: true, json: async () => body });
const fallback = 'https://makesite-api.onrender.com';

test('only https on onrender.com', () => {
  assert.equal(cleanUrl('https://x.onrender.com/'), 'https://x.onrender.com');
  for (const bad of ['http://x.onrender.com', 'https://onrender.com.evil.io', 'https://evilonrender.com', 'https://a@x.onrender.com', '', null])
    assert.equal(cleanUrl(bad), '', String(bad));
});
test('uses the saved address first, then saves a new one', async () => {
  const s = store({ [SAVE_KEY]: 'https://old.onrender.com' });
  const b = createApiBase({ fallback, storage: s, fetchFn: reply({ url: 'https://new.onrender.com' }) });
  assert.equal(b.get(), 'https://old.onrender.com');
  assert.equal(await b.refresh(), true);
  assert.equal(b.get(), 'https://new.onrender.com'); assert.equal(s.getItem(SAVE_KEY), 'https://new.onrender.com');
});
test('keeps the current address when the lookup fails or is empty', async () => {
  for (const fetchFn of [async () => { throw new Error('down'); }, async () => ({ ok: false }), reply({}), reply({ url: '' }), reply({ url: 'http://x.onrender.com' })]) {
    const b = createApiBase({ fallback, storage: store(), fetchFn });
    assert.equal(await b.refresh(), false); assert.equal(b.get(), fallback);
  }
});
