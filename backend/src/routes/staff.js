import { randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import argon2 from 'argon2';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../config/database.js';
import { requireStaff, staffCookieName, staffCookieOptions, staffRoles, staffSession } from '../middleware/staff-session.js';
import { staffReportsRouter } from './staff-reports.js';

const router = Router();
const credentials = z.strictObject({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_.-]{2,39}$/),
  password: z.string().min(1).max(100),
});
const attempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { message: 'Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.' },
});
let dummyHash;

function requireJson(req, res, next) {
  if (!req.is('application/json')) return res.status(415).json({ message: 'Gunakan format JSON untuk permintaan ini.' });
  next();
}

function invalidCredentials(res) {
  return res.status(401).json({ message: 'Username atau password salah.' });
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
}, staffSession);

router.post('/login', attempts, requireJson, async (req, res) => {
  const result = credentials.safeParse(req.body);
  if (!result.success) return invalidCredentials(res);
  const { username, password } = result.data;
  const { rows: [account] } = await pool.query(
    'SELECT id, username, role, password_hash FROM staff_accounts WHERE username = $1 AND active = true', [username],
  );
  if (!account) dummyHash ||= argon2.hash(randomBytes(32));
  const verified = await argon2.verify(account?.password_hash ?? await dummyHash, password);
  if (!verified || !account) return invalidCredentials(res);

  await promisify(req.session.regenerate).call(req.session);
  req.session.staffId = account.id;
  await promisify(req.session.save).call(req.session);
  return res.json({ username: account.username, role: account.role });
});

router.get('/session', requireStaff(...staffRoles), (req, res) => {
  res.json({ username: req.staff.username, role: req.staff.role });
});

router.post('/logout', requireJson, async (req, res) => {
  await promisify(req.session.destroy).call(req.session);
  res.clearCookie(staffCookieName, staffCookieOptions).status(204).end();
});

router.use('/reports', staffReportsRouter);

export { router as staffRouter };
