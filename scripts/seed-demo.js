import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { pool } from '../backend/src/config/database.js';

const database = new URL(process.env.DATABASE_URL);
const base = new URL(process.argv[2] || `http://127.0.0.1:${process.env.PORT || 3000}`);
if (process.env.NODE_ENV === 'production' || !['127.0.0.1', 'localhost'].includes(database.hostname) ||
    base.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(base.hostname)) {
  throw new Error('Data presentasi hanya dapat dibuat pada server dan PostgreSQL lokal.');
}

const local = new URL('../.tools/', import.meta.url);
const seedKeyFile = new URL('demo-seed-key.txt', local);
const output = new URL('laporan-presentasi-lokal.json', local);
const proof = await readFile(new URL('../database/seeds/bukti-simulasi.png', import.meta.url));
const fixtures = [
  { name: 'Verifikasi, klarifikasi, Divisi Inti', category: 'attendance', party: 'Asisten Simulasi A',
    story: 'SIMULASI A. Catatan kehadiran kelompok contoh tidak cocok dengan daftar latihan.' },
  { name: 'Eskalasi otomatis ke Dosen Pembina', category: 'grades', party: 'AST-03',
    story: 'SIMULASI B. Nilai latihan pada dua rekap fiktif berbeda. AST-03 adalah identitas akun contoh Divisi Inti.' },
  { name: 'Penutupan administratif oleh Admin Lab', category: 'other', party: 'Asisten Simulasi C',
    story: 'SIMULASI C. Pengiriman contoh tercatat dua kali dalam latihan penanganan laporan.' },
];

try {
  const { rows: [alias] } = await pool.query(`SELECT 1 FROM staff_identity_aliases i JOIN staff_accounts a ON a.id = i.staff_id
    WHERE i.identity_key = 'ast-03' AND a.role = 'inti'`);
  if (!alias) throw new Error('Daftarkan AST-03 sebagai alias akun Divisi Inti sebelum membuat data demo.');
  await mkdir(local, { recursive: true });
  try { await writeFile(seedKeyFile, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 }); }
  catch (error) { if (error.code !== 'EEXIST') throw error; }
  const seedKey = await readFile(seedKeyFile, 'utf8');

  const examples = [];
  for (const fixture of fixtures) {
    const requestKey = createHash('sha256').update(seedKey).update(fixture.name).digest('hex');
    const body = new FormData();
    body.append('report', JSON.stringify({
      requestKey, reporterKind: 'participant', reporterName: '', reporterReference: '', date: '2026-12-01',
      approximate: false, location: 'Laboratorium Komputer Simulasi', category: fixture.category,
      chronology: fixture.story, description: 'Gambar latihan dengan penanda BUKTI SIMULASI.', confirmed: true,
      parties: [{ kind: 'assistant', identification: fixture.party, unknown: false },
        { kind: 'participant', identification: 'Praktikan Fiktif', unknown: false }],
    }));
    body.append('images', new Blob([proof], { type: 'image/png' }), 'bukti-simulasi.png');
    const response = await fetch(new URL('/api/reports', base), { method: 'POST', body, signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`Data demo gagal dibuat (HTTP ${response.status}).`);
    const { code } = await response.json();
    const hash = createHash('sha256').update(code).digest();
    const { rows: [report] } = await pool.query('SELECT id, status FROM reports WHERE tracking_code_hash = $1', [hash]);
    if (!report) throw new Error('Server demo dan perintah seed menggunakan database yang berbeda.');
    examples.push({ scenario: fixture.name, reportId: report.id, trackingCode: code, status: report.status });
  }
  await writeFile(output, JSON.stringify({ baseUrl: base.origin, reports: examples }, null, 2), { mode: 0o600 });
  console.log('Tiga skenario tersedia di .tools/laporan-presentasi-lokal.json. Status laporan lama dipertahankan.');
} catch (error) {
  console.error(`Persiapan demo gagal: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
