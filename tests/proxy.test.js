import { test } from 'node:test';
import assert from 'node:assert/strict';

test('trusts exactly one proxy hop only when TRUST_PROXY is enabled', async () => {
  process.env.TRUST_PROXY = 'true';
  const { app } = await import('../backend/src/app.js');
  assert.equal(app.get('trust proxy'), 1);
});
