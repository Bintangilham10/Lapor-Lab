import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { app } from '../backend/src/app.js';

test('server serves frontend and health without exposing private files', async () => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.equal((await (await fetch(`${base}/api/health`)).json()).status, 'ok');
    const page = await fetch(base);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /LaporLab/);
    assert.ok(page.headers.get('content-security-policy'));
    for (const path of ['/.env', '/storage/uploads/example.png', '/backend/src/server.js']) {
      assert.equal((await fetch(base + path)).status, 404);
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
