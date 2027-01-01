import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanProfile } from './profile.js';

test('profile', () => {
  assert.deepEqual(cleanProfile({ name: ' A ', bio: 'b', extra: 1 }), { name: 'A', bio: 'b', photo: '' });
  assert.ok(cleanProfile({ name: '' }).error);
  assert.ok(cleanProfile({ name: 'A', photo: 'https://x/y.png' }).error);
});
