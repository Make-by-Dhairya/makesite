import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanSite, validSlug } from './site.js';

const ok = { title: 'The Coding Website', html: '<!doctype html><h1>Hi</h1>' };
test('slugs', () => {
  assert.ok(validSlug('thecodingwebsite'));
  for (const bad of ['dashboard', 'api', 'ab', 'Has Space', '-x-', 'a/b', undefined]) assert.equal(validSlug(bad), false, String(bad));
});
test('accepts a normal site', () => assert.equal(cleanSite(ok).title, ok.title));
test('refuses bad sites', () => {
  for (const html of ['', 'plain text', '<html><input type="password">', "<body><input TYPE=password>", '<body><input autocomplete="cc-number">', '<body>' + 'x'.repeat(800_000), '<body><img src="data:image/png;base64,' + 'A'.repeat(950_000) + '">'])
    assert.ok(cleanSite({ ...ok, html }).error);
  assert.ok(cleanSite({ ...ok, title: '' }).error);
});
