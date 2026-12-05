import { pool } from '../backend/src/config/database.js';

try {
  const result = await pool.query('SELECT current_database() AS name');
  console.log(`PostgreSQL tersambung: ${result.rows[0].name}`);
} catch {
  console.error('PostgreSQL belum tersambung. Periksa Docker, npm run db:up, dan konfigurasi .env.');
  process.exitCode = 1;
} finally {
  await pool.end();
}
