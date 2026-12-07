import { randomBytes } from 'node:crypto';
import { appendFile, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const template = await readFile(new URL('.env.example', root), 'utf8');
const password = randomBytes(24).toString('hex');
const sessionSecret = randomBytes(32).toString('hex');
const envFile = new URL('.env', root);
try {
  const local = template.replaceAll('replace-with-local-password', password).replace('replace-with-session-secret', sessionSecret);
  await writeFile(envFile, local, { flag: 'wx', mode: 0o600 });
  console.log('.env dibuat dengan konfigurasi lokal acak.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  const existing = await readFile(envFile, 'utf8');
  if (/^\s*(?:export\s+)?SESSION_SECRET\s*=/m.test(existing)) {
    console.log('.env sudah memiliki pengaturan sesi.');
  } else {
    await appendFile(envFile, `${existing.endsWith('\n') ? '' : '\n'}SESSION_SECRET=${sessionSecret}\n`);
    console.log('Konfigurasi sesi ditambahkan ke .env.');
  }
}
