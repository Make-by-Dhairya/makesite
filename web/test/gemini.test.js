import test from 'node:test';
import assert from 'node:assert/strict';
import { extractHtml, generateSite, MODELS } from '../src/gemini.js';
import { frameDoc, SANDBOX } from '../src/frame.js';

const page = '<!doctype html><html><body>Hi</body></html>';
const reply = (status, body) => ({ ok: status === 200, status, json: async () => body });
const good = reply(200, { candidates: [{ content: { parts: [{ text: '```html\n' + page + '\n```' }] } }] });

test('takes the HTML out of a reply', () => {
  assert.equal(extractHtml('Sure!\n' + page + '\nEnjoy'), page);
  assert.throws(() => extractHtml('<html><body>cut off'));
});
test('falls back to the next model', async () => {
  const used = [];
  const out = await generateSite({ key: 'k', title: 't', prompt: 'p', fetchFn: async url => { used.push(url); return used.length === 1 ? reply(404, {}) : good; } });
  assert.equal(out, page); assert.ok(used[1].includes(MODELS[1]));
});
test('bad key stops at once', async () => {
  let n = 0;
  await assert.rejects(generateSite({ key: 'k', title: 't', prompt: 'p', fetchFn: async () => { n++; return reply(400, { error: { message: 'API key not valid' } }); } }), /rejected/);
  assert.equal(n, 1);
});
test('published pages are isolated', () => {
  assert.ok(!SANDBOX.includes('allow-same-origin'));
  const d = frameDoc(page);
  assert.ok(d.indexOf('Content-Security-Policy') < d.indexOf('<body>'));
  assert.equal(d.match(/<!doctype/gi).length, 1);
});
