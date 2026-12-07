import { createHash } from 'node:crypto';
import { mkdir, open, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { pool } from '../config/database.js';

const uploads = fileURLToPath(new URL('../../../storage/uploads/', import.meta.url));
const router = Router();
const maxFiles = 5;
const maxBytes = 5 * 1024 * 1024;
const digest = value => createHash('sha256').update(value).digest();
const word = limit => z.string().trim().min(1).max(limit).refine(value => !value.includes('\0'));
const identity = z.string().trim().max(160).refine(value => !value.includes('\0'));
const kind = z.enum(['assistant', 'participant']);
const submission = z.strictObject({
  requestKey: z.string().regex(/^[a-f0-9]{64}$/),
  reporterKind: kind,
  reporterName: identity,
  reporterReference: identity,
  date: z.iso.date().refine(value => !value.startsWith('0000-')),
  approximate: z.boolean(),
  location: word(160),
  category: z.enum(['bribery', 'attendance', 'grades', 'other']),
  chronology: word(3000),
  description: word(1800),
  confirmed: z.literal(true),
  parties: z.array(z.strictObject({ kind, identification: word(160), unknown: z.boolean() })).min(1).max(5),
});
const trackingCode = z.string().trim().toUpperCase().regex(/^[A-F0-9]{32}$/);
const tracking = z.strictObject({ code: trackingCode });
const attachment = tracking.extend({ attachmentId: z.uuid() });

function limit(max) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.' },
  });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxBytes, files: maxFiles, fields: 1, fieldSize: 32 * 1024, parts: maxFiles + 2 },
}).array('images', maxFiles);

function readUpload(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return res.status(415).json({ message: 'Kirim formulir dan gambar sebagai multipart/form-data.' });
  }
  upload(req, res, error => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'Ukuran setiap gambar maksimal 5 MiB.' });
    return res.status(400).json({ message: 'Unggahan tidak valid. Pilih maksimal lima gambar JPG, PNG, atau WebP.' });
  });
}

const pngSignature = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const pngEnd = Buffer.from('0000000049454e44ae426082', 'hex');

function imageType(buffer) {
  if (buffer.length >= 45 && buffer.subarray(0, 16).equals(pngSignature) && buffer.subarray(-12).equals(pngEnd)) return 'image/png';
  if (buffer.length >= 8 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff && buffer.readUInt16BE(buffer.length - 2) === 0xffd9) return 'image/jpeg';
  if (buffer.length >= 20 && buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.readUInt32LE(4) === buffer.length - 8 && buffer.toString('ascii', 8, 12) === 'WEBP' &&
      ['VP8 ', 'VP8L', 'VP8X'].includes(buffer.toString('ascii', 12, 16))) return 'image/webp';
  return null;
}

function validatedImage(file) {
  const mediaType = imageType(file.buffer);
  if (!mediaType || file.mimetype !== mediaType) return null;
  const filename = file.originalname.replace(/[\u0000-\u001f\u007f/\\]/g, '_').trim();
  return { buffer: file.buffer, mediaType, filename: [...filename].slice(0, 255).join('') || 'bukti' };
}

async function saveReport(data, images, codeHash) {
  const client = await pool.connect();
  const written = [];
  let committing = false;
  try {
    await client.query('BEGIN');
    const { rows: [report] } = await client.query(`
      INSERT INTO reports (tracking_code_hash, reporter_kind, reporter_name, reporter_class,
        reporter_assistant_code, incident_date, incident_date_is_estimate, incident_context,
        category, chronology, evidence_description, confirmed_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, statement_timestamp())
      ON CONFLICT (tracking_code_hash) DO NOTHING RETURNING id`, [
      codeHash, data.reporterKind, data.reporterName || null,
      data.reporterKind === 'participant' ? data.reporterReference || null : null,
      data.reporterKind === 'assistant' ? data.reporterReference || null : null,
      data.date, data.approximate, data.location, data.category, data.chronology, data.description,
    ]);

    if (report) {
      for (const [index, party] of data.parties.entries()) {
        await client.query(`INSERT INTO report_parties (report_id, position, kind, identification, identity_unknown)
          VALUES ($1, $2, $3, $4, $5)`, [report.id, index + 1, party.kind, party.identification, party.unknown]);
      }
      await mkdir(uploads, { recursive: true, mode: 0o700 });
      for (const image of images) {
        const { rows: [file] } = await client.query(`INSERT INTO report_attachments
          (report_id, original_filename, media_type, size_bytes) VALUES ($1, $2, $3, $4) RETURNING storage_key`,
        [report.id, image.filename, image.mediaType, image.buffer.length]);
        const path = join(uploads, file.storage_key);
        const handle = await open(path, 'wx', 0o600);
        written.push(path);
        try { await handle.writeFile(image.buffer); }
        finally { await handle.close(); }
      }
    }

    committing = true;
    await client.query('COMMIT');
    return Boolean(report);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    // If COMMIT was sent, preserve files in case PostgreSQL committed before the connection failed.
    if (!committing) {
      const removed = await Promise.allSettled(written.map(path => unlink(path)));
      if (removed.some(result => result.status === 'rejected')) console.error('Pembersihan berkas laporan gagal.');
    }
    throw error;
  } finally {
    client.release();
  }
}

function notFound(res) {
  return res.status(404).json({ message: 'Laporan atau lampiran tidak ditemukan. Periksa kembali kode pelacakan.' });
}

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post('/', limit(12), readUpload, async (req, res) => {
  let payload;
  try { payload = JSON.parse(req.body?.report); }
  catch { return res.status(400).json({ message: 'Data formulir tidak valid.' }); }
  const result = submission.safeParse(payload);
  if (!result.success) return res.status(400).json({ message: 'Periksa isian wajib, persetujuan, dan data pihak terlapor sebelum mengirim.' });
  if (!req.files?.length) return res.status(400).json({ message: 'Sertakan minimal satu gambar bukti.' });
  const images = req.files.map(validatedImage);
  if (images.some(image => !image)) return res.status(400).json({ message: 'Isi gambar tidak cocok dengan format JPG, PNG, atau WebP.' });

  // A random request key and the validated content identify retries of the same submission.
  const proof = images.map(image => [image.filename, image.mediaType, digest(image.buffer).toString('hex')]);
  const code = digest(JSON.stringify(['laporlab-tracking-v1', result.data, proof])).subarray(0, 16).toString('hex').toUpperCase();
  const created = await saveReport(result.data, images, digest(code));
  return res.status(created ? 201 : 200).json({ code });
});

router.post('/track', limit(30), async (req, res) => {
  const result = tracking.safeParse(req.body);
  if (!result.success) return notFound(res);

  const { rows: [report] } = await pool.query(`SELECT r.status, r.category,
      to_char(r.incident_date, 'YYYY-MM-DD') AS date, r.incident_date_is_estimate AS approximate,
      r.closure_summary AS outcome,
      (SELECT json_agg(json_build_object('status', h.status, 'changedAt', h.changed_at) ORDER BY h.id)
       FROM report_status_history h WHERE h.report_id = r.id) AS history,
      (SELECT json_agg(json_build_object('id', a.id, 'filename', a.original_filename) ORDER BY a.created_at, a.id)
       FROM report_attachments a WHERE a.report_id = r.id) AS attachments
    FROM reports r WHERE r.tracking_code_hash = $1`, [digest(result.data.code)]);
  if (!report) return notFound(res);
  return res.json({ ...report, history: report.history || [], attachments: report.attachments || [] });
});

router.post('/attachment', limit(30), async (req, res, next) => {
  const result = attachment.safeParse(req.body);
  if (!result.success) return notFound(res);
  const { rows: [file] } = await pool.query(`SELECT a.storage_key, a.original_filename, a.media_type
    FROM report_attachments a JOIN reports r ON r.id = a.report_id
    WHERE a.id = $1 AND r.tracking_code_hash = $2`, [result.data.attachmentId, digest(result.data.code)]);
  if (!file) return notFound(res);

  res.download(file.storage_key, file.original_filename, {
    root: uploads,
    headers: { 'Content-Type': file.media_type, 'Cache-Control': 'no-store' },
    acceptRanges: false,
    lastModified: false,
  }, error => {
    if (!error) return;
    if (!res.headersSent && error.status === 404) return notFound(res);
    next(error);
  });
});

export { router as reportsRouter };
