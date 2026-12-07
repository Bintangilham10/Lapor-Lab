import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { readdir, readFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import argon2 from 'argon2';
import pg from 'pg';

const localUrl = new URL(process.env.DATABASE_URL);
if (process.env.NODE_ENV === 'production' || !['127.0.0.1', 'localhost'].includes(localUrl.hostname)) {
  throw new Error('Gunakan PostgreSQL lokal untuk pengujian workflow.');
}
const name = `laporlab_test_${randomBytes(6).toString('hex')}`;
const owner = new pg.Client({ connectionString: localUrl.href });
let databaseCreated = false;
let pool;
let server;
let uploadDirectory;

try {
  await owner.connect();
  await owner.query(`CREATE DATABASE ${name}`);
  databaseCreated = true;
  localUrl.pathname = `/${name}`;
  process.env.DATABASE_URL = localUrl.href;
  process.env.NODE_ENV = 'test';
  process.env.SESSION_SECRET = randomBytes(32).toString('hex');
  ({ pool } = await import('../backend/src/config/database.js'));
  ({ reportUploadDirectory: uploadDirectory } = await import('../backend/src/services/report-files.js'));
  const migrations = new URL('../database/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter(file => /^\d{3}_.+\.sql$/.test(file)).sort()) {
    await pool.query(await readFile(new URL(file, migrations), 'utf8'));
  }

  const { app } = await import('../backend/src/app.js');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  await workflow(`http://127.0.0.1:${server.address().port}/api/`);
  console.log('Semua pemeriksaan workflow lulus.');
} finally {
  try {
    if (server) await new Promise(resolve => server.close(resolve));
    if (pool && uploadDirectory) {
      const { rows: [table] } = await pool.query("SELECT to_regclass('public.report_attachments') AS name");
      if (table.name) {
        const { rows } = await pool.query('SELECT storage_key FROM report_attachments');
        for (const file of rows) await unlink(join(uploadDirectory, file.storage_key)).catch(error => {
          if (error.code !== 'ENOENT') throw error;
        });
      }
    }
  } finally {
    try {
      if (pool) await pool.end();
      if (databaseCreated) await owner.query(`DROP DATABASE ${name}`);
    } finally { await owner.end(); }
  }
}

async function workflow(base) {
  const png = await readFile(new URL('../database/seeds/bukti-simulasi.png', import.meta.url));
  const password = randomBytes(18).toString('base64url');
  const passHash = await argon2.hash(password);
  const roles = { admin: 'admin', inti: 'inti', 'inti-lain': 'inti', pembina: 'pembina' };
  const accounts = {};
  for (const [username, role] of Object.entries(roles)) {
    const { rows: [entry] } = await pool.query(`INSERT INTO staff_accounts (username, role, password_hash)
      VALUES ($1,$2,$3) RETURNING id`, [username, role, passHash]);
    accounts[username] = entry.id;
  }
  await pool.query("INSERT INTO staff_identity_aliases (identity_key, staff_id) VALUES ('ast-03', $1)", [accounts.inti]);

  const cookies = {};
  const request = (path, body, username) => fetch(base + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(username ? { cookie: cookies[username] } : {}),
      ...(body && !(body instanceof FormData) ? { 'content-type': 'application/json' } : {}) },
    body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body),
  });
  async function expect(responsePromise, status) {
    const response = await responsePromise;
    if (response.status !== status) assert.fail(`HTTP ${response.status}, expected ${status}: ${await response.text()}`);
    return response;
  }
  const json = async (responsePromise, status = 200) => (await expect(responsePromise, status)).json();
  const detail = (username, id) => request(`staff/reports/${id}`, undefined, username);
  const act = (username, id, data) => request(`staff/reports/${id}/actions`, data, username);
  const queue = async username => (await json(request('staff/reports', undefined, username))).reports;
  const track = code => json(request('reports/track', { code }));
  const key = () => randomBytes(32).toString('hex');
  const makeReport = (name = 'Asisten fiktif') => ({
    requestKey: key(), reporterKind: 'participant', reporterName: '', reporterReference: '', date: '2026-12-01',
    approximate: false, location: 'Lab Komputer Simulasi', chronology: 'Uji alur LaporLab', category: 'attendance',
    description: 'Bukti fiktif', confirmed: true,
    parties: [{ kind: 'assistant', identification: name, unknown: false }, { kind: 'participant', identification: 'Praktikan Fiktif', unknown: true }],
  });
  function multipart(field, data, bytes, filename) {
    const form = new FormData();
    form.append(field, JSON.stringify(data));
    if (bytes) form.append('images', new Blob([bytes], { type: 'image/png' }), filename);
    return form;
  }
  const submit = (data, bytes = png) => request('reports', multipart('report', data, bytes, 'bukti-uji.png'));
  async function create(data) {
    const { code } = await json(submit(data), 201);
    assert.match(code, /^[A-F0-9]{32}$/);
    const hash = createHash('sha256').update(code).digest();
    const { rows: [report] } = await pool.query(`SELECT id, reporter_kind, reporter_name, reporter_class,
      reporter_assistant_code FROM reports WHERE tracking_code_hash = $1`, [hash]);
    assert.equal(report.reporter_kind, data.reporterKind);
    assert.equal(report.reporter_name, data.reporterName || null);
    assert.equal(report.reporter_class, (data.reporterKind === 'participant' && data.reporterReference) || null);
    assert.equal(report.reporter_assistant_code, (data.reporterKind === 'assistant' && data.reporterReference) || null);
    return { id: report.id, code };
  }

  await expect(request('staff/reports'), 401);
  await expect(request('staff/login', { username: 'admin', password: 'salah' }), 401);
  for (const [username, role] of Object.entries(roles)) {
    const login = await expect(request('staff/login', { username, password }), 200);
    const cookie = login.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly.*SameSite=Strict/i);
    cookies[username] = cookie.split(';')[0];
    assert.deepEqual(await json(request('staff/session', undefined, username)), { username, role });
  }
  await expect(submit(makeReport(), null), 400);
  await expect(submit(makeReport(), Buffer.from('file teks')), 400);
  await expect(submit({ ...makeReport(), parties: [] }), 400);
  const draft = makeReport();
  const normal = await create(draft);
  assert.equal((await json(submit(draft))).code, normal.code);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM report_parties WHERE report_id = $1', [normal.id])).rows[0].n, 2);
  await expect(request('reports/track', { code: key().slice(0, 32) }), 404);
  assert.ok((await queue('admin')).some(report => report.id === normal.id));
  for (const user of ['inti', 'pembina']) await expect(detail(user, normal.id), 404);
  console.log('Lulus: login, validasi gambar dan pihak terlapor, kode salah, serta antrean awal.');

  await expect(act('admin', normal.id, { action: 'verify' }), 204);
  await expect(act('admin', normal.id, { action: 'note', text: 'Catatan internal pengujian' }), 204);
  await expect(act('admin', normal.id, { action: 'request-info', text: 'Di mana lokasi kejadian?' }), 204);
  const waiting = await track(normal.code);
  assert.equal(waiting.status, 'needs_information');
  assert.equal(waiting.messages[0].text, 'Di mana lokasi kejadian?');
  assert.ok(!JSON.stringify(waiting).includes('Catatan internal pengujian'));
  const second = await create(makeReport('AST-03'));
  assert.ok((await queue('pembina')).some(report => report.id === second.id));
  await expect(detail('admin', second.id), 404);
  await expect(detail('inti', second.id), 404);
  const reply = { code: normal.code, requestId: waiting.pendingRequestId, requestKey: key(), text: 'Ruang praktik contoh.' };
  await expect(request('reports/reply', multipart('reply', { ...reply, code: second.code }, png, 'tambahan.png')), 404);
  const answered = await json(request('reports/reply', multipart('reply', reply, png, 'tambahan.png')), 201);
  assert.equal(answered.status, 'under_review');
  assert.equal(answered.messages[1].text, reply.text);
  const extra = answered.attachments.find(file => file.messageId === answered.messages[1].id);
  assert.ok(extra);
  const retry = await json(request('reports/reply', multipart('reply', reply, png, 'tambahan.png')));
  assert.equal(retry.attachments.length, 2);
  await expect(request('reports/attachment', { code: second.code, attachmentId: extra.id }), 404);
  const download = await expect(request('reports/attachment', { code: normal.code, attachmentId: extra.id }), 200);
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), png);
  assert.equal((await json(detail('admin', normal.id))).notes[0].text, 'Catatan internal pengujian');
  console.log('Lulus: klarifikasi, catatan internal, bukti tambahan, pengiriman ulang, dan isolasi laporan.');

  await expect(act('admin', normal.id, { action: 'assign', assigneeId: accounts.inti }), 204);
  await expect(detail('admin', normal.id), 404);
  const evidence = `staff/reports/${normal.id}/attachments/${extra.id}`;
  await expect(request(evidence, undefined, 'admin'), 404);
  await expect(request(evidence, undefined, 'inti'), 200);
  await expect(act('inti-lain', normal.id, { action: 'resolve', reason: 'Bukan penanggung jawab' }), 409);
  await expect(act('inti', normal.id, { action: 'request-info', text: 'Kapan kejadiannya?' }), 204);
  const secondQuestion = await track(normal.code);
  const replyWithoutFile = { ...reply, requestId: secondQuestion.pendingRequestId, text: 'Awal sesi.' };
  assert.equal((await json(request('reports/reply', multipart('reply', replyWithoutFile)), 201)).status, 'in_progress');
  await expect(act('inti', normal.id, { action: 'resolve', reason: 'Ditangani untuk simulasi' }), 204);
  const finished = await track(normal.code);
  assert.equal(finished.outcome, 'Ditangani untuk simulasi');
  assert.deepEqual(finished.history.map(event => event.status),
    ['received', 'under_review', 'needs_information', 'under_review', 'in_progress', 'needs_information', 'in_progress', 'resolved']);

  await expect(act('pembina', second.id, { action: 'verify' }), 204);
  await expect(act('pembina', second.id, { action: 'assign', assigneeId: accounts.pembina }), 204);
  await expect(act('pembina', second.id, { action: 'resolve', reason: 'Eskalasi selesai untuk simulasi' }), 204);
  const duplicate = await create({ ...makeReport('Duplikat fiktif'), reporterKind: 'assistant',
    reporterName: 'Pelapor Asisten Fiktif', reporterReference: 'AST-SIM-04' });
  await expect(act('admin', duplicate.id, { action: 'verify' }), 204);
  await expect(act('admin', duplicate.id, { action: 'close', reason: 'Duplikat laporan simulasi' }), 204);
  assert.equal((await track(duplicate.code)).status, 'closed_without_action');
  const manual = await create(makeReport('Pengalihan fiktif'));
  await expect(act('admin', manual.id, { action: 'verify' }), 204);
  await expect(act('admin', manual.id, { action: 'escalate', assigneeId: accounts.pembina, reason: 'Pemeriksaan netral' }), 204);
  await expect(detail('admin', manual.id), 404);
  await expect(detail('pembina', manual.id), 200);
  assert.ok(!JSON.stringify(await track(manual.code)).includes('Pemeriksaan netral'));
  await expect(request('staff/logout', {}, 'inti'), 204);
  await expect(request(evidence, undefined, 'inti'), 401);
  console.log('Lulus: hak penanggung jawab, eskalasi otomatis dan manual, penutupan, hasil publik, dan logout.');

  const wrongCode = key().slice(0, 32);
  for (let attempt = 0; attempt <= 30; attempt += 1) {
    const response = await request('reports/track', { code: wrongCode });
    if (response.status === 429) {
      assert.ok(Number(response.headers.get('retry-after')) > 0);
      console.log('Lulus: percobaan kode pelacakan dibatasi.');
      return;
    }
    assert.equal(response.status, 404);
    await response.json();
  }
  assert.fail('Percobaan pelacakan melebihi batas tanpa HTTP 429.');
}
