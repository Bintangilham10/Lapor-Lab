import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

process.env.TRUST_PROXY = 'true';
const { app } = await import('../backend/src/app.js');

test('trusts exactly one proxy hop only when TRUST_PROXY is enabled', () => {
  assert.equal(app.get('trust proxy'), 1);
});

test('sends HTTP requests from the proxy to HTTPS and serves direct requests', async () => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const host = `127.0.0.1:${server.address().port}`;
  const base = `http://${host}`;
  try {
    const forwarded = await fetch(`${base}/api/health?x=1`, {
      redirect: 'manual', headers: { 'X-Forwarded-Proto': 'http' },
    });
    assert.equal(forwarded.status, 308);
    assert.equal(forwarded.headers.get('location'), `https://${host}/api/health?x=1`);

    const secure = await fetch(`${base}/api/health`, { headers: { 'X-Forwarded-Proto': 'https' } });
    assert.equal(secure.status, 200);
    assert.equal((await fetch(`${base}/api/health`)).status, 200);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
