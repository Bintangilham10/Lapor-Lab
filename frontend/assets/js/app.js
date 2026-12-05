const status = document.querySelector('#server-status');
try {
  const response = await fetch('/api/health');
  if (!response.ok) throw new Error('Backend unavailable');
  const data = await response.json();
  status.textContent = data.status === 'ok' ? 'Backend terhubung. Database diperiksa terpisah melalui npm run db:check.' : 'Backend belum siap.';
} catch {
  status.textContent = 'Backend belum tersambung. Jalankan npm run dev dan buka http://127.0.0.1:3000.';
}
