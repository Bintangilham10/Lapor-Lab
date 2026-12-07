import { fileURLToPath } from 'node:url';

export const reportUploadDirectory = fileURLToPath(new URL('../../../storage/uploads/', import.meta.url));

export function downloadReportFile(res, file, onError) {
  res.download(file.storage_key, file.original_filename, {
    root: reportUploadDirectory,
    headers: { 'Content-Type': file.media_type, 'Cache-Control': 'no-store' },
    acceptRanges: false,
    lastModified: false,
  }, error => { if (error) onError(error); });
}
