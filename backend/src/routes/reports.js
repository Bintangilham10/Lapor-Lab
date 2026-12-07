import { createHash } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { pool } from '../config/database.js';
import { conversationColumns } from '../services/report-conversation.js';
import { downloadReportFile, withReportFilesTransaction } from '../services/report-files.js';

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
const clarificationReply = tracking.extend({
  requestId: z.uuid(),
  requestKey: z.string().regex(/^[a-f0-9]{64}$/),
  text: word(1600),
});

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
  return withReportFilesTransaction(async (client, storeAttachments) => {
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
      await storeAttachments(report.id, images);
    }
    return Boolean(report);
  });
}

function imageFingerprint(images) {
  return images.map(image => [image.filename, image.mediaType, digest(image.buffer).toString('hex')]);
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
  const proof = imageFingerprint(images);
  const code = digest(JSON.stringify(['laporlab-tracking-v1', result.data, proof])).subarray(0, 16).toString('hex').toUpperCase();
  const created = await saveReport(result.data, images, digest(code));
  return res.status(created ? 201 : 200).json({ code });
});

async function reportForTracking(codeHash) {
  const { rows: [report] } = await pool.query(`SELECT r.status, r.category,
      to_char(r.incident_date, 'YYYY-MM-DD') AS date, r.incident_date_is_estimate AS approximate,
      r.closure_summary AS outcome,
      (SELECT json_agg(json_build_object('status', h.status, 'changedAt', h.changed_at) ORDER BY h.id)
       FROM report_status_history h WHERE h.report_id = r.id) AS history,
      (SELECT json_agg(json_build_object('id', a.id, 'filename', a.original_filename, 'messageId', a.message_id) ORDER BY a.created_at, a.id)
       FROM report_attachments a WHERE a.report_id = r.id) AS attachments,
      ${conversationColumns}
    FROM reports r WHERE r.tracking_code_hash = $1`, [codeHash]);
  if (!report) return null;
  return { ...report, history: report.history || [], attachments: report.attachments || [], messages: report.messages || [] };
}

router.post('/track', limit(30), async (req, res) => {
  const result = tracking.safeParse(req.body);
  if (!result.success) return notFound(res);

  const report = await reportForTracking(digest(result.data.code));
  if (!report) return notFound(res);
  return res.json(report);
});

router.post('/reply', limit(20), readUpload, async (req, res) => {
  let payload;
  try { payload = JSON.parse(req.body?.reply); }
  catch { return res.status(400).json({ message: 'Data jawaban tidak valid.' }); }
  const result = clarificationReply.safeParse(payload);
  if (!result.success) return res.status(400).json({ message: 'Periksa kode pelacakan dan isi jawaban.' });
  const images = (req.files || []).map(validatedImage);
  if (images.some(image => !image)) return res.status(400).json({ message: 'Isi gambar tidak cocok dengan format JPG, PNG, atau WebP.' });

  const { code, requestId, requestKey, text } = result.data;
  const codeHash = digest(code);
  const replyDigest = digest(JSON.stringify([requestKey, text, imageFingerprint(images)]));
  const outcome = await withReportFilesTransaction(async (client, storeAttachments) => {
    const { rows: [report] } = await client.query('SELECT id, status FROM reports WHERE tracking_code_hash = $1 FOR UPDATE', [codeHash]);
    if (!report) return 'missing';
    const { rows: [question] } = await client.query(`SELECT q.resume_status, a.reply_digest
      FROM report_messages q LEFT JOIN report_messages a ON a.reply_to_id = q.id
      WHERE q.report_id = $1 AND q.id = $2 AND q.staff_id IS NOT NULL`, [report.id, requestId]);
    if (!question) return 'missing';
    if (question.reply_digest) return question.reply_digest.equals(replyDigest) ? 'replayed' : 'unavailable';
    if (report.status !== 'needs_information') return 'unavailable';

    const { rows: [message] } = await client.query(`INSERT INTO report_messages (report_id, body, reply_to_id, reply_digest)
      VALUES ($1, $2, $3, $4) RETURNING id`, [report.id, text, requestId, replyDigest]);
    await storeAttachments(report.id, images, message.id);
    await client.query('UPDATE reports SET status = $2 WHERE id = $1', [report.id, question.resume_status]);
    return 'created';
  });
  if (outcome === 'missing') return notFound(res);
  if (outcome === 'unavailable') return res.status(409).json({ message: 'Permintaan ini sudah dijawab atau ditutup. Buka pelacakan terbaru.' });
  return res.status(outcome === 'created' ? 201 : 200).json(await reportForTracking(codeHash));
});

router.post('/attachment', limit(30), async (req, res, next) => {
  const result = attachment.safeParse(req.body);
  if (!result.success) return notFound(res);
  const { rows: [file] } = await pool.query(`SELECT a.storage_key, a.original_filename, a.media_type
    FROM report_attachments a JOIN reports r ON r.id = a.report_id
    WHERE a.id = $1 AND r.tracking_code_hash = $2`, [result.data.attachmentId, digest(result.data.code)]);
  if (!file) return notFound(res);

  downloadReportFile(res, file, error => {
    if (!res.headersSent && error.status === 404) return notFound(res);
    next(error);
  });
});

export { router as reportsRouter };
