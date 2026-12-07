import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { reportsRouter } from './routes/reports.js';
import { staffRouter } from './routes/staff.js';

export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'LaporLab', stage: 'scaffold' });
});

app.use('/api/reports', reportsRouter);
app.use('/api/staff', staffRouter);

const animationAssets = {
  'gsap.js': 'gsap/dist/gsap.min.js',
  'scroll-trigger.js': 'gsap/dist/ScrollTrigger.min.js',
  'motion.js': 'motion/dist/motion.js',
  'lenis.js': 'lenis/dist/lenis.min.js',
  'lenis.css': 'lenis/dist/lenis.css',
};
for (const [name, source] of Object.entries(animationAssets)) {
  const path = fileURLToPath(new URL(`../../node_modules/${source}`, import.meta.url));
  app.get(`/assets/vendor/${name}`, (req, res) => res.sendFile(path));
}

app.use(express.static(fileURLToPath(new URL('../../frontend/', import.meta.url))));
app.use((req, res) => res.status(404).json({ message: 'Halaman atau endpoint tidak ditemukan.' }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status === 400 ? 400 : error.status === 413 ? 413 : 500;
  res.status(status).json({ message: status === 400 ? 'Format JSON tidak valid.' : status === 413 ? 'Permintaan terlalu besar.' : 'Terjadi kesalahan server.' });
});
