import test from 'node:test';
import assert from 'node:assert/strict';
import { assetIds, joinAssets, splitAssets } from './assets.js';
import { cleanSite } from './site.js';

const pic = c => 'data:image/jpeg;base64,' + c.repeat(400_000);
test('pictures are split out and put back exactly', () => {
  const html = `<body><img src="${pic('A')}"><img src="${pic('B')}"><img src="${pic('A')}">`;
  const s = splitAssets(html);
  assert.equal(s.assets.size, 2); assert.ok(s.html.length < 200);
  assert.deepEqual(assetIds(s.html), [...s.assets.keys()]);
  assert.equal(joinAssets(s.html, s.assets), html);
});
test('a site with several pictures can be published', () => {
  const r = cleanSite({ title: 't', html: `<body><img src="${pic('A')}"><img src="${pic('B')}">` });
  assert.equal(r.error, undefined); assert.equal(r.assets.size, 2);
});
