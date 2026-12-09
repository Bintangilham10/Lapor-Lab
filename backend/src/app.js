import express from 'express';
import helmet from 'helmet';
import { fileURLToPath } from 'node:url';
import { reportsRouter } from './routes/reports.js';
import { staffRouter } from './routes/staff.js';

export const app = express();
app.disable('x-powered-by');
// Behind Cloudflare Tunnel every request arrives from the tunnel container. Trusting that one hop
// lets rate limits count each visitor separately and lets the secure staff cookie be set over HTTPS.
if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
  // A report typed over plain HTTP can be read on the visitor's network, so the proxy's HTTP requests
  // are sent to HTTPS. 308 keeps the method and body. Direct local requests carry no forwarded protocol.
  app.use((req, res, next) => {
    if (req.get('X-Forwarded-Proto') !== 'http') return next();
    res.redirect(308, `https://${req.get('Host')}${req.originalUrl}`);
  });
}
// blob: lets the report form preview chosen evidence images before upload. Fonts and stylesheets are
// served from this server, so no other origin is allowed. Inline styles remain for the animation libraries.
app.use(helmet({ contentSecurityPolicy: { directives: {
  'img-src': ["'self'", 'data:', 'blob:'],
  'font-src': ["'self'", 'data:'],
  'style-src': ["'self'", "'unsafe-inline'"],
} } }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'LaporLab', stage: 'scaffold' });
});

app.use('/api/reports', reportsRouter);
app.use('/api/staff', staffRouter);

// Fonts are served from this server so reporters' browsers never contact a third-party font host.
const vendorAssets = {
  'gsap.js': 'gsap/dist/gsap.min.js',
  'scroll-trigger.js': 'gsap/dist/ScrollTrigger.min.js',
  'motion.js': 'motion/dist/motion.js',
  'lenis.js': 'lenis/dist/lenis.min.js',
  'lenis.css': 'lenis/dist/lenis.css',
  'fonts/plex-sans-400.woff2': '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2',
  'fonts/plex-sans-500.woff2': '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff2',
  'fonts/plex-sans-600.woff2': '@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2',
  'fonts/plex-mono-400.woff2': '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
  'fonts/plex-mono-500.woff2': '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2',
};
for (const [name, source] of Object.entries(vendorAssets)) {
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
