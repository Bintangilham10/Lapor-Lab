import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { pool } from '../backend/src/config/database.js';

const directory = new URL('../database/migrations/', import.meta.url);
// Application-specific advisory lock, shared by all LaporLab migration runs.
const lockKey = 0x4c4c4142;

async function migrate() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL belum disetel.');

  const filenames = (await readdir(directory))
    .filter(name => /^\d{3}_[a-z0-9_]+\.sql$/.test(name))
    .sort();
  const migrations = await Promise.all(filenames.map(async name => {
    const sql = (await readFile(new URL(name, directory), 'utf8')).replace(/\r\n/g, '\n');
    return { name, sql, hash: createHash('sha256').update(sql).digest('hex') };
  }));

  const client = await pool.connect();
  const applied = [];
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path = public, pg_catalog');
    await client.query('SELECT pg_advisory_xact_lock($1::bigint)', [lockKey]);
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY,
      checksum text NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT statement_timestamp()
    )`);
    const { rows } = await client.query('SELECT filename, checksum FROM schema_migrations ORDER BY filename');

    for (const [index, row] of rows.entries()) {
      const migration = migrations[index];
      if (migration?.name !== row.filename || migration.hash !== row.checksum) {
        throw new Error(`Riwayat migrasi tidak cocok pada ${row.filename}. Gunakan migrasi baru untuk perubahan skema.`);
      }
    }
    for (const { name, sql, hash } of migrations.slice(rows.length)) {
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)', [name, hash]);
      applied.push(name);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  if (applied.length === 0) console.log('Database sudah memakai semua migrasi.');
  for (const name of applied) console.log(`Migrasi diterapkan: ${name}`);
}

try {
  await migrate();
} catch (error) {
  console.error(`Migrasi gagal: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
