import { mkdir, open, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/database.js';

export const reportUploadDirectory = fileURLToPath(new URL('../../../storage/uploads/', import.meta.url));

export async function withReportFilesTransaction(work) {
  const client = await pool.connect();
  const written = [];
  let committing = false;
  try {
    await client.query('BEGIN');
    const result = await work(client, async (reportId, images, messageId = null) => {
      if (!images.length) return;
      await mkdir(reportUploadDirectory, { recursive: true, mode: 0o700 });
      for (const image of images) {
        const { rows: [file] } = await client.query(`INSERT INTO report_attachments
          (report_id, original_filename, media_type, size_bytes, message_id)
          VALUES ($1, $2, $3, $4, $5) RETURNING storage_key`,
        [reportId, image.filename, image.mediaType, image.buffer.length, messageId]);
        const path = join(reportUploadDirectory, file.storage_key);
        const handle = await open(path, 'wx', 0o600);
        written.push(path);
        try { await handle.writeFile(image.buffer); }
        finally { await handle.close(); }
      }
    });
    committing = true;
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    // Preserve files when the result of COMMIT is unknown.
    if (!committing) {
      const removed = await Promise.allSettled(written.map(path => unlink(path)));
      if (removed.some(result => result.status === 'rejected')) console.error('Pembersihan berkas laporan gagal.');
    }
    throw error;
  } finally {
    client.release();
  }
}

export function downloadReportFile(res, file, onError) {
  res.download(file.storage_key, file.original_filename, {
    root: reportUploadDirectory,
    headers: { 'Content-Type': file.media_type, 'Cache-Control': 'no-store' },
    acceptRanges: false,
    lastModified: false,
  }, error => { if (error) onError(error); });
}
