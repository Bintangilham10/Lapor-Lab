import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const template = await readFile(new URL('.env.example', root), 'utf8');
const password = randomBytes(24).toString('hex');
try {
  await writeFile(new URL('.env', root), template.replaceAll('replace-with-local-password', password), { flag: 'wx' });
  console.log('.env dibuat dengan password database lokal acak.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('.env sudah ada; konfigurasi dipertahankan.');
}
