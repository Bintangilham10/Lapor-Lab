import { pool } from '../backend/src/config/database.js';

const [username, alias] = process.argv.slice(2);

try {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL belum disetel.');
  if (!username || !alias?.trim() || alias.length > 160) {
    throw new Error('Gunakan npm run staff:alias -- <username> "<nama atau kode>".');
  }
  const { rowCount } = await pool.query(`INSERT INTO staff_identity_aliases (identity_key, staff_id)
    SELECT normalize_staff_identity($2), id FROM staff_accounts WHERE username = $1
    ON CONFLICT (identity_key) DO UPDATE SET staff_id = EXCLUDED.staff_id
      WHERE staff_identity_aliases.staff_id = EXCLUDED.staff_id`, [username, alias]);
  if (!rowCount) throw new Error('Akun tidak ditemukan atau identitas sudah dipakai akun lain.');
  console.log('Identitas petugas terdaftar untuk pencocokan laporan.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
