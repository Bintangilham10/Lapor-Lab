import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';

export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'LaporLab', stage: 'scaffold' });
});

app.use(express.static(fileURLToPath(new URL('../../frontend/', import.meta.url))));
app.use((req, res) => res.status(404).json({ message: 'Halaman atau endpoint tidak ditemukan.' }));
app.use((error, req, res, next) => {
  const status = error.status === 400 ? 400 : error.status === 413 ? 413 : 500;
  res.status(status).json({ message: status === 400 ? 'Format JSON tidak valid.' : status === 413 ? 'Permintaan terlalu besar.' : 'Terjadi kesalahan server.' });
});
