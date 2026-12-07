import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { pool } from '../backend/src/config/database.js';

const [username, role] = process.argv.slice(2);

try {
  if (!/^[a-z0-9][a-z0-9_.-]{2,39}$/.test(username || '') || !['admin', 'inti', 'pembina'].includes(role)) {
    throw new Error('Gunakan npm run staff:create -- <username> <admin|inti|pembina>.');
  }
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL belum disetel.');
  const password = randomBytes(18).toString('base64url');
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const { rowCount } = await pool.query(`INSERT INTO staff_accounts (username, password_hash, role)
    VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING`, [username, passwordHash, role]);
  if (rowCount === 0) throw new Error(`Username ${username} sudah dipakai.`);
  console.log(`Username: ${username}\nPeran: ${role}\nPassword: ${password}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
