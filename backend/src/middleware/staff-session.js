import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import { pool } from '../config/database.js';

export const staffRoles = ['admin', 'inti', 'pembina'];
export const staffCookieName = 'laporlab_staff';
export const staffCookieOptions = {
  path: '/api/staff', httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production',
};

const secret = process.env.SESSION_SECRET;
const PgStore = connectPgSimple(session);
export const staffSession = secret && Buffer.byteLength(secret) >= 32 ? session({
  name: staffCookieName,
  secret,
  store: new PgStore({ pool, tableName: 'staff_sessions' }),
  resave: false,
  saveUninitialized: false,
  cookie: { ...staffCookieOptions, maxAge: 4 * 60 * 60 * 1000 },
}) : (req, res) => res.status(503).json({ message: 'Login petugas belum dikonfigurasi.' });

export function requireStaff(...allowedRoles) {
  return async (req, res, next) => {
    const id = req.session?.staffId;
    if (!id) return res.status(401).json({ message: 'Masuk ke portal petugas terlebih dahulu.' });
    const { rows: [account] } = await pool.query(
      'SELECT id, username, role FROM staff_accounts WHERE id = $1 AND active = true', [id],
    );
    if (!account) return res.status(401).json({ message: 'Sesi petugas tidak tersedia. Masuk kembali.' });
    if (!allowedRoles.includes(account.role)) return res.status(403).json({ message: 'Akses tidak tersedia untuk peran ini.' });
    req.staff = account;
    next();
  };
}
