const main = document.querySelector('#main-content');
const announcement = document.querySelector('#announcement');
const menu = document.querySelector('.menu-toggle');
const categories = ['Dugaan suap atau imbalan', 'Manipulasi presensi', 'Manipulasi nilai', 'Pelanggaran integritas lainnya'];
const roles = { admin: 'Administrator Lab', inti: 'Divisi Inti', pembina: 'Dosen Pembina' };
const parties = ['Asisten', 'Praktikan'];
const trackingExample = '7Q4M-9R2X-6W8N';
const categoryKeys = ['bribery', 'attendance', 'grades', 'other'];
const reportStatuses = {
  received: 'Diterima', under_review: 'Diverifikasi', needs_information: 'Perlu informasi',
  in_progress: 'Ditindaklanjuti', resolved: 'Selesai', closed_without_action: 'Ditutup tanpa tindak lanjut',
};
const maxImageSize = 5 * 1024 * 1024;
const steps = ['Pelapor', 'Kejadian', 'Bukti', 'Tinjau'];

let step = 0;
let draft = newDraft();
let submitted;
let tracked;
let trackedCode;
let replyAttempt;
let requestKey;
let sendingReport = false;
let submitError = '';
let staffRole;
let staffUsername;
let checkingStaffSession = false;
let staffMessage = '';
let selected;
let caseFilter = '';
let queuePage = 1;
let staffQueue;
let staffDetail;
let staffLoading = false;
let staffViewVersion = 0;
let activePage;

function newDraft() {
  return { type: '', name: '', reporterCode: '', date: '', approximate: false, location: '', category: '', story: '', explanation: '', confirmed: false, files: [], parties: [{ kind: '', identity: '', unknown: false }] };
}

const trackingSample = {
  ...newDraft(), type: 'Praktikan', date: '2026-12-01', category: categories[0],
  location: 'Ruang praktikum demo, sesi pagi',
  parties: [{ kind: 'Asisten', identity: 'Asisten B (AST-02)' }], files: ['bukti-simulasi.png'],
  story: 'Contoh pelaporan dugaan pelanggaran praktikum.', explanation: 'Jadwal sesi dapat diperiksa.',
  status: 'Perlu informasi', history: ['Diterima', 'Diverifikasi', 'Ditindaklanjuti', 'Perlu informasi'],
  messages: [{ author: 'Divisi Inti', text: 'Mohon tambahkan sesi praktikum dan jelaskan bagaimana Anda mengetahui kejadian tersebut.' }],
};

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function field(name, label, value = '', options = {}) {
  const { type = 'text', required = false, placeholder = '', help = '', max = 160, autocomplete = '' } = options;
  const attrs = `id="${name}" name="${name}" ${required ? 'required' : ''} ${help ? `aria-describedby="${name}-hint"` : ''} ${autocomplete ? `autocomplete="${autocomplete}"` : ''}`;
  const hint = help ? `<p class="hint" id="${name}-hint">${escape(help)}</p>` : '';
  const control = type === 'textarea'
    ? `<textarea ${attrs} maxlength="${max}" placeholder="${escape(placeholder)}">${escape(value)}</textarea>`
    : `<input ${attrs} type="${type}" maxlength="${max}" value="${escape(value)}" placeholder="${escape(placeholder)}">`;
  return `<div class="field"><label for="${name}">${label}</label>${hint}${control}</div>`;
}

function select(name, label, items, value = '', required = true) {
  const options = items.map(item => `<option${value === item ? ' selected' : ''}>${escape(item)}</option>`).join('');
  return `<div class="field"><label for="${name}">${label}</label><div class="select"><select id="${name}" name="${name}" ${required ? 'required' : ''}><option value="">Pilih</option>${options}</select></div></div>`;
}

function action(label, name, style = '') {
  return `<button type="button" class="button ${style}" data-action="${name}">${label}</button>`;
}

function link(label, page, style = '') {
  return `<a class="button ${style}" href="#${page}">${label}</a>`;
}

function go(page) {
  if (location.hash === `#${page}`) show();
  else location.hash = page;
}

function show(focus = true) {
  const page = location.hash.slice(1);
  if (page === 'main-content') { main.focus(); return; }
  const views = { beranda, panduan, lapor: reportForm, diterima, lacak, laporan: trackDetail, petugas: staffEntry, portal };
  activePage = Object.hasOwn(views, page) ? page : 'beranda';
  menu.setAttribute('aria-expanded', 'false');
  const inPortal = activePage === 'portal' && Boolean(staffRole) && !checkingStaffSession;
  document.querySelector('#site-header').hidden = inPortal;
  document.querySelector('#site-footer').hidden = inPortal;
  document.querySelector('#staff-nav-link').href = staffRole ? '#portal' : '#petugas';
  for (const item of document.querySelectorAll('.topbar nav a')) {
    item.toggleAttribute('data-current', item.hash === `#${activePage}`);
    if (item.hasAttribute('data-current')) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  window.laporLabAnimations?.reset();
  main.innerHTML = views[activePage]();
  const title = main.querySelector('h1');
  document.title = title ? `LaporLab | ${title.textContent}` : 'LaporLab';
  if (focus && title) {
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  window.laporLabAnimations?.render(activePage, main);
}

function beranda() {
  return `<div class="container home">
    <div class="home-grid hero">
      <section><h1>Laporkan dugaan pelanggaran dalam praktikum laboratorium</h1>
      <p class="intro">Untuk praktikan dan asisten laboratorium. Ceritakan kejadian yang Anda ketahui. Identitas pelapor boleh dikosongkan.</p>
      <div class="actions">${link('Buat laporan', 'lapor')}${link('Baca panduan', 'panduan', 'secondary')}</div></section>
      <section class="panel track-card"><h2>Sudah mengirim laporan?</h2>
        <p class="muted">Gunakan kode pelacakan untuk melihat status atau menjawab pertanyaan petugas.</p>
        ${link('Lacak laporan', 'lacak')}<p class="hint">Tidak perlu membuat akun pelapor.</p>
      </section>
    </div>
    <div class="home-grid preparation">
      <section><h2>Siapkan informasi kejadian</h2><ul><li>Tanggal, lokasi, dan konteks praktikum.</li><li>Pihak yang diduga terlibat, jika diketahui.</li><li>Kronologi dan gambar bukti.</li></ul>
      <p class="hint"><strong>Sertakan minimal satu gambar bukti.</strong> Jelaskan kaitannya dengan kejadian.</p></section>
      <section><h2>Setelah laporan dikirim</h2><ol><li>Simpan kode rahasia laporan.</li><li>Admin memeriksa kelengkapan.</li><li>Jawab jika petugas meminta informasi tambahan.</li><li>Pantau status hingga hasil penanganan.</li></ol></section>
    </div>
  </div>`;
}

function panduan() {
  return `<div class="content"><h1>Panduan pelaporan</h1><div class="form-layout">
    <section class="panel stack" aria-label="Isi laporan">
      <div><h2>Kejadian yang dapat dilaporkan</h2><p>${categories.join(', ')}.</p></div>
      <div><h2>Cara menulis kronologi</h2><p>Sebutkan apa yang terjadi, siapa yang diduga terlibat, kapan dan di mana. Jelaskan bagaimana Anda mengetahuinya.</p></div>
      <div><h2>Identitas dan bukti</h2><p>Nama, kelas, dan kode asisten pelapor boleh dikosongkan. Sertakan minimal satu gambar bukti dan jelaskan bagian yang berkaitan dengan kejadian.</p></div>
    </section>
    <aside class="panel dark"><h2>Simpan kode rahasia</h2><p>Kode dipakai untuk melihat perkembangan laporan. Simpan sebelum menutup halaman agar dapat digunakan kembali.</p>${link('Buat laporan', 'lapor', 'secondary')}</aside>
  </div></div>`;
}

function reportForm() {
  if (sendingReport) return '<div class="content"><h1>Mengirim laporan</h1><p role="status">Bukti sedang dikirim. Tunggu sampai kode pelacakan muncul.</p></div>';
  const titles = ['Buat laporan', 'Ceritakan kejadian', 'Tambahkan informasi pendukung', 'Periksa laporan'];
  const fields = [reporterFields, incidentFields, evidenceFields, reviewFields];
  return `<div class="content"><h1>${titles[step]}</h1>
  <ol class="steps" aria-label="Langkah formulir">${steps.map((label, index) => `<li ${index === step ? 'aria-current="step"' : index < step ? 'class="done"' : ''}><span>${index + 1}</span>${label}</li>`).join('')}</ol>
  <div class="form-layout">
    <form class="panel" id="report-form">${fields[step]()}<div id="report-error" role="alert" class="error" ${submitError ? '' : 'hidden'}>${escape(submitError)}</div>
      <div class="actions">${step ? action('Kembali', 'previous', 'secondary') : link('Kembali', 'beranda', 'secondary')}
        <button class="button" type="submit">${['Lanjut ke kejadian', 'Lanjut ke bukti', 'Tinjau laporan', 'Kirim laporan'][step]}</button></div>
    </form>
    <aside class="panel dark"><h2>Sebelum melanjutkan</h2><p>Ceritakan kejadian yang Anda ketahui. Pisahkan pengalaman langsung dari informasi orang lain.</p><p>Petugas memeriksa isi laporan sebelum mengambil tindakan.</p></aside>
  </div></div>`;
}

function reporterFields() {
  return `<h2>Tentang pelapor</h2>
    <fieldset><legend>Anda melapor sebagai</legend><div class="two">
      ${['Praktikan', 'Asisten Laboratorium'].map(type => `<label class="choice"><input type="radio" name="type" value="${type}" required ${draft.type === type ? 'checked' : ''}> ${type}</label>`).join('')}
    </div></fieldset>
    <p class="notice">Kosongkan identitas jika ingin melapor secara anonim.</p>
    <div class="two">${field('name', 'Nama pelapor (opsional)', draft.name)}
    ${draft.type ? field('reporterCode', draft.type === 'Praktikan' ? 'Kelas (opsional)' : 'Kode asisten pelapor (opsional)', draft.reporterCode) : ''}</div>`;
}

function incidentFields() {
  return `<h2>Pihak yang dilaporkan</h2>
    ${draft.parties.map((person, index) => partyFields(person, index)).join('')}
    <div>${draft.parties.length < 5 ? action('Tambah pihak terlapor', 'add-party', 'secondary') : '<p class="hint">Demo mendukung hingga lima pihak terlapor.</p>'}</div>
    <div class="two">${field('date', 'Tanggal kejadian (wajib)', draft.date, { type: 'date', required: true })}
    ${select('category', 'Kategori (wajib)', categories, draft.category)}</div>
    <label class="check"><input type="checkbox" name="approximate" ${draft.approximate ? 'checked' : ''}> Tanggal merupakan perkiraan</label>
    ${field('location', 'Lokasi atau konteks praktikum (wajib)', draft.location, { required: true })}
    ${field('story', 'Kronologi (wajib)', draft.story, {
      type: 'textarea', required: true, max: 3000,
      help: 'Jelaskan apa, siapa, kapan, di mana, bagaimana, dan dari mana Anda mengetahui kejadian.'
    })}`;
}

function partyFields(person, index) {
  const suffix = index + 1;
  return `<fieldset class="party"><legend>Pihak ${suffix}</legend><div class="form-fields">
    ${select(`kind-${index}`, 'Jenis pihak (wajib)', parties, person.kind)}
    <label class="check"><input type="checkbox" name="unknown-${index}" ${person.unknown ? 'checked' : ''}> Identitas tidak diketahui atau tidak ada dalam daftar</label>
    ${field(`identity-${index}`, person.unknown ? 'Keterangan pengenal (wajib)' : 'Nama atau kode pihak terlapor (wajib)', person.identity, { required: true })}
    ${draft.parties.length > 1 ? `<div>${action(`Hapus pihak ${suffix}`, `delete-party-${index}`, 'secondary')}</div>` : ''}
  </div></fieldset>`;
}

function evidenceFields() {
  return `<h2>Bukti pendukung</h2>
    <div class="field"><label for="evidence">Gambar bukti (wajib)</label>
      <p class="hint" id="evidence-hint">Sertakan 1 sampai 5 gambar JPG, PNG, atau WebP. Ukuran maksimal 5 MiB per gambar.</p>
      <input type="file" id="evidence" accept="image/jpeg,image/png,image/webp" multiple aria-required="true" aria-describedby="evidence-hint report-error">
    </div>
    <ul class="files" aria-label="Lampiran dipilih">${draft.files.map((file, index) =>
      `<li><span>${escape(file.name)}</span>${action(`Hapus lampiran ${index + 1}`, `delete-file-${index}`, 'secondary')}</li>`).join('')}</ul>
    ${field('explanation', 'Informasi pendukung (wajib)', draft.explanation, {
      type: 'textarea', required: true, max: 1800,
      help: 'Jelaskan apa yang terlihat pada gambar dan kaitannya dengan kejadian.'
    })}`;
}

function summary(report, includeIdentity = true) {
  const rows = [
    ['Jenis pelapor', report.type],
    ...(includeIdentity ? [['Identitas pelapor', [report.name, report.reporterCode].filter(Boolean).join(' · ') || 'Tidak dicantumkan']] : []),
    ['Pihak yang dilaporkan', report.parties.map(person => `${person.kind}: ${person.identity}${person.unknown ? ' (identitas belum diketahui)' : ''}`).join('\n')],
    ['Tanggal dan konteks', `${formatDate(report.date)}${report.approximate ? ' (perkiraan)' : ''} · ${report.location}`],
    ['Kategori', report.category], ['Kronologi', report.story],
    ['Informasi pendukung', report.explanation], ['Lampiran', report.files.map(file => file.name ?? file).join(', ') || 'Tanpa gambar']
  ];
  return `<dl class="summary">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
}

function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value));
}

function reviewFields() {
  return `<h2>Ringkasan laporan</h2>${summary(draft)}
    <div class="actions">${action('Ubah pelapor', 'edit-0', 'secondary')}${action('Ubah kejadian', 'edit-1', 'secondary')}${action('Ubah bukti', 'edit-2', 'secondary')}</div>
    <label class="check"><input type="checkbox" name="confirmed" required ${draft.confirmed ? 'checked' : ''}> Saya menyampaikan laporan dengan jujur berdasarkan informasi yang saya ketahui.</label>`;
}

function diterima() {
  if (!submitted) return unavailable('Belum ada laporan yang dikirim di tab ini.', 'lapor', 'Buat laporan');
  return `<div class="content narrow"><section class="panel stack"><h1>Laporan diterima</h1>
    <p>Simpan kode ini untuk melihat perkembangan laporan, termasuk setelah halaman dimuat ulang.</p>
    <code class="code" id="report-code">${escape(submitted.code)}</code>
    <div class="actions">${action('Salin kode', 'copy', 'secondary')}${action('Unduh kode', 'download', 'secondary')}</div>
    <p id="copy-status" role="status"></p>
    <p class="hint">Jangan bagikan kode. Siapa pun yang memilikinya dapat melihat status dan mengunduh bukti.</p>
    <form id="tracking-form"><p class="error" id="tracking-error" role="alert" hidden></p>
      <p class="hint" role="status" id="tracking-progress" hidden>Sedang mencari laporan…</p>
      <div class="actions"><button class="button">Lihat perkembangan</button>${link('Kembali ke beranda', 'beranda', 'secondary')}</div>
    </form>
  </section></div>`;
}

function lacak() {
  return `<div class="content narrow"><section class="panel"><h1>Lacak laporan</h1>
    <p>Masukkan kode pelacakan yang disimpan setelah mengirim laporan.</p>
    <form id="tracking-form">${field('tracking-code', 'Kode pelacakan (wajib)', '', { required: true, max: 50 })}
      <p class="error" id="tracking-error" role="alert" hidden></p>
      <p class="hint" role="status" id="tracking-progress" hidden>Sedang mencari laporan…</p>
      <div class="actions"><button class="button">Lacak laporan</button>${action('Gunakan kode contoh', 'example-code', 'secondary')}</div>
    </form></section></div>`;
}

function badge(status) {
  const tone = status === 'Perlu informasi' ? 'wait' : status === 'Diverifikasi' ? 'review' : '';
  return `<span class="badge ${tone}">${escape(status)}</span>`;
}

function thread(report, internal = false) {
  if (!report.messages.length) return `<p class="muted">${internal ? 'Belum ada catatan internal.' : 'Belum ada pesan untuk pelapor.'}</p>`;
  return report.messages.map(message => {
    const author = internal ? message.author : ({ staff: 'Petugas', reporter: 'Pelapor' }[message.author] ?? message.author);
    const date = message.createdAt ? ` · ${escape(formatMessageTime(message.createdAt))}` : '';
    return `<div class="message"><strong>${escape(author)}</strong>${date ? `<span class="hint">${date}</span>` : ''}<p>${escape(message.text)}</p></div>`;
  }).join('');
}

function formatMessageTime(value) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function clarificationForm() {
  return `<form id="stored-reply-form">
    ${field('reply', 'Jawaban klarifikasi (wajib)', '', { type: 'textarea', required: true, max: 1600 })}
    <div class="field"><label for="reply-images">Gambar tambahan (opsional)</label>
      <p class="hint" id="reply-images-hint">Maksimal lima gambar JPG, PNG, atau WebP. Maksimal 5 MiB per gambar.</p>
      <input id="reply-images" name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-describedby="reply-images-hint reply-error">
    </div>
    <p class="error" id="reply-error" role="alert" hidden></p>
    <p class="hint" id="reply-progress" role="status" hidden>Sedang mengirim jawaban…</p>
    <div><button class="button" type="submit">Kirim jawaban</button></div>
  </form>`;
}

function unavailable(message, page, label) {
  return `<div class="content narrow"><section class="panel"><h1>${escape(message)}</h1>${link(label, page)}</section></div>`;
}

function trackDetail() {
  if (!tracked) return unavailable('Masukkan kode untuk membuka laporan.', 'lacak', 'Lacak laporan');
  if (trackedCode) return storedReportDetail();
  return `<div class="content"><p class="demo-note">Data simulasi</p><h1>Perkembangan laporan</h1>
    <p>${badge(tracked.status)}</p>
    <div class="case-layout"><section class="panel stack"><h2>Pesan dari petugas</h2>${thread(tracked)}
      ${tracked.status === 'Perlu informasi' ? `<form id="reply-form">${field('reply', 'Keterangan tambahan (wajib)', '', { type: 'textarea', required: true, max: 1600 })}<div><button class="button">Kirim jawaban</button></div></form>` : ''}
      ${tracked.outcome ? `<section class="notice"><h2>Hasil penanganan</h2><p>${escape(tracked.outcome)}</p></section>` : ''}
      <details><summary>Ringkasan laporan</summary>${summary(tracked)}</details>
    </section><aside class="panel"><h2>Riwayat penanganan</h2><ol class="timeline">${tracked.history.map(status => `<li>${escape(status)}</li>`).join('')}</ol></aside></div>
  </div>`;
}

function storedReportDetail() {
  return `<div class="content"><div class="back-nav">${link('Kembali ke pelacakan', 'lacak', 'secondary')}</div>
    <h1>Perkembangan laporan</h1><p>${badge(reportStatuses[tracked.status])}</p>
    <div class="case-layout">
      <section class="panel stack"><h2>Ringkasan laporan</h2>
        <p>${escape(categories[categoryKeys.indexOf(tracked.category)])} · ${escape(formatDate(tracked.date))}${tracked.approximate ? ' (perkiraan)' : ''}</p>
        <h2>Percakapan dengan petugas</h2>${thread(tracked)}
        ${tracked.pendingRequestId ? clarificationForm() : `<div>${action('Perbarui status', 'refresh-tracking', 'secondary')}</div><p class="error" id="refresh-error" role="alert" hidden></p>`}
        <h2>Hasil penanganan</h2><p>${escape(tracked.outcome || 'Belum ada hasil penanganan.')}</p>
        <h2>Gambar bukti</h2>
        <ul class="files" aria-label="Gambar bukti">${tracked.attachments.map((file, index) =>
          `<li><span>${escape(file.filename)}${file.messageId ? ' · Bukti tambahan' : ''}</span>${action(`Unduh gambar ${index + 1}`, `download-evidence-${index}`, 'secondary')}</li>`).join('')}</ul>
        <p class="error" id="attachment-error" role="alert" hidden></p>
      </section>
      <aside class="panel"><h2>Riwayat penanganan</h2><ol class="timeline">${tracked.history.map(event =>
        `<li><strong>${escape(reportStatuses[event.status])}</strong><br><span class="hint">${escape(formatMessageTime(event.changedAt))}</span></li>`).join('')}</ol></aside>
    </div></div>`;
}

function staffEntry() {
  if (checkingStaffSession) return '<div class="content"><h1>Portal petugas</h1><p role="status">Memeriksa sesi petugas…</p></div>';
  return `<div class="content"><div class="back-nav">${link('Kembali ke beranda', 'beranda', 'secondary')}</div><div class="form-layout">
    <section class="panel dark"><h2>Penanganan laporan</h2><p>Administrator memeriksa kelengkapan, Divisi Inti menindaklanjuti, dan dosen pembina menangani eskalasi.</p></section>
    <section class="panel stack"><h1>Masuk ke portal petugas</h1>
      <form id="staff-form">
        ${field('username', 'Username', '', { required: true, max: 40, autocomplete: 'username' })}
        ${field('password', 'Password', '', { type: 'password', required: true, max: 100, autocomplete: 'current-password' })}
        <p class="error" id="staff-error" role="alert" ${staffMessage ? '' : 'hidden'}>${escape(staffMessage)}</p>
        <p class="hint" id="staff-progress" role="status" hidden>Sedang masuk…</p>
        <div><button class="button">Masuk</button></div>
      </form>
    </section>
  </div></div>`;
}

function portal() {
  if (!staffRole || checkingStaffSession) return staffEntry();
  return `<div class="portal">
    <aside class="portal-sidebar">
      <a href="#beranda" class="brand">LaporLab</a>
      <p>${escape(staffUsername)}<br>${roles[staffRole]}</p>
      <nav aria-label="Navigasi petugas">
        <a href="#portal" data-action="queue" ${selected ? '' : 'aria-current="page"'}>Antrean laporan</a>
        <a href="#petugas" data-action="leave">Keluar</a>
      </nav>
    </aside>
    <div class="portal-main">
      <div class="back-nav">${selected ? action('Kembali ke antrean', 'queue', 'secondary') : link('Kembali ke beranda', 'beranda', 'secondary')}</div>
      ${staffMessage ? `<p class="error" role="alert">${escape(staffMessage)}</p>` : ''}
      ${selected ? staffDetail ? caseDetail(staffDetail) : `<h1>Detail laporan</h1>${staffLoading ? '<p role="status">Memuat laporan…</p>' : action('Coba lagi', 'reload-staff', 'secondary')}` : queue()}
    </div>
  </div>`;
}

function queue() {
  const descriptions = {
    admin: 'Periksa kelengkapan laporan dan tentukan jalur penanganannya.',
    inti: 'Buka kasus yang diteruskan dan catat tindakan berikutnya.',
    pembina: 'Tangani kasus yang dialihkan karena konflik kepentingan.'
  };
  return `<h1>${staffRole === 'pembina' ? 'Laporan eskalasi' : 'Antrean laporan'}</h1>
    <p class="demo-note">Laboratorium Demo · ${roles[staffRole]}</p>
    <p class="notice">${descriptions[staffRole]}</p>
    <section class="panel stack"><h2>Laporan yang dapat diakses</h2>
      <div class="field"><label for="case-filter">Saring berdasarkan status</label><div class="select"><select id="case-filter">
        <option value="">Semua status</option>${Object.entries(reportStatuses).map(([key, label]) =>
          `<option value="${key}" ${key === caseFilter ? 'selected' : ''}>${label}</option>`).join('')}
      </select></div></div>
      <div id="queue-results" aria-live="polite">${queueResults()}</div>
    </section>`;
}

function queueResults() {
  if (staffLoading) return '<p role="status">Memuat antrean…</p>';
  if (!staffQueue) return action('Coba lagi', 'reload-staff', 'secondary');
  const { reports, page, hasNext } = staffQueue;
  const pagination = page > 1 || hasNext ? `<div class="actions" aria-label="Halaman antrean">
    ${page > 1 ? action('Halaman sebelumnya', 'queue-prev', 'secondary') : ''}
    <span>Halaman ${page}</span>${hasNext ? action('Halaman berikutnya', 'queue-next', 'secondary') : ''}</div>` : '';
  if (!reports.length && page > 1) return `<p class="muted">Halaman ini kosong.</p>${pagination}`;
  if (!reports.length) return `<p class="muted">${caseFilter ? 'Tidak ada laporan yang cocok dengan filter ini.' : 'Belum ada laporan dalam antrean ini.'}</p>`;
  return `<ul class="queue">${reports.map(report => `<li>
    <div><small class="muted">${escape(formatDate(report.date))}</small><strong>${escape(categories[categoryKeys.indexOf(report.category)])}</strong></div>
    ${badge(reportStatuses[report.status])}<span class="hint">${escape(report.assignee || 'Belum ditugaskan')}</span>
    <button type="button" class="button secondary" data-action="open-${escape(report.id)}" aria-label="Buka laporan ${escape(report.id.slice(0, 8))}">Buka laporan</button>
  </li>`).join('')}</ul>${pagination}`;
}

function caseDetail(report) {
  const details = { ...report,
    type: report.reporterKind === 'assistant' ? 'Asisten Laboratorium' : 'Praktikan',
    name: report.reporterName, reporterCode: report.reporterClass || report.reporterAssistantCode,
    category: categories[categoryKeys.indexOf(report.category)],
    parties: report.parties.map(party => ({ kind: party.kind === 'assistant' ? 'Asisten' : 'Praktikan', identity: party.identification, unknown: party.unknown })),
    files: report.files.map(file => file.filename),
  };
  return `<h1>Laporan ${escape(report.id.slice(0, 8))}</h1><p>${badge(reportStatuses[report.status])}</p>
    <div class="case-layout">
      <section class="panel stack"><h2>Kronologi dan bukti</h2>${summary(details)}
      <h2>Unduh gambar bukti</h2><ul class="files">${report.files.map((file, index) =>
        `<li><span>${escape(file.filename)}${file.messageId ? ' · Bukti tambahan' : ''}</span>${action('Unduh gambar', `staff-file-${index}`, 'secondary')}</li>`).join('')}</ul>
      <h2>Percakapan dengan pelapor</h2>${thread(report)}
      ${report.pendingRequestId ? '<p class="notice warning">Menunggu jawaban pelapor.</p>' : ''}
      <h2>Catatan internal</h2><p class="hint">Hanya dapat dibaca petugas yang berwenang menangani laporan ini.</p>
      ${thread({ messages: report.notes }, true)}
      <h2>Riwayat status</h2><ol>${report.history.map(event => `<li>${escape(reportStatuses[event.status])} · ${escape(formatDate(event.changedAt))}</li>`).join('')}</ol>
      <h2>Tindakan tercatat</h2>${report.activity.length ? `<ol>${report.activity.map(event =>
        `<li>${staffActionText[event.action]} · ${escape(event.actor)}${event.assignee ? ` menugaskan ${escape(event.assignee)}` : ''}${event.reason ? `<p>${escape(event.reason)}</p>` : ''}</li>`).join('')}</ol>` : '<p>Belum ada tindakan petugas.</p>'}
      ${report.outcome ? `<h2>Hasil penanganan</h2><p class="message">${escape(report.outcome)}</p>` : ''}</section>
      <aside class="panel stack"><h2>Tindakan petugas</h2>
        <p class="hint">Penanggung jawab utama<br><strong>${escape(report.assignee || 'Belum ditugaskan')}</strong></p>
        ${staffActions(report)}
        <div>${action('Perbarui laporan', 'reload-staff', 'secondary')}</div>
      </aside>
    </div>`;
}

const staffActionText = {
  verify: 'Mulai verifikasi', assign: 'Tetapkan penanggung jawab', escalate: 'Alihkan ke dosen pembina',
  close: 'Tutup administratif', resolve: 'Selesaikan penanganan',
  'request-info': 'Minta klarifikasi', note: 'Tambah catatan internal',
};

function staffActions(report) {
  if (!report.actions.length) return '<p>Tidak ada tindakan yang tersedia untuk akun ini.</p>';
  return `<div class="form-fields">${report.actions.map(kind => {
    if (kind === 'assign' && !report.assignees.length) return '<p>Belum ada penanggung jawab yang dapat ditugaskan.</p>';
    if (kind === 'escalate' && !report.escalationAssignees.length) return '<p>Belum ada pembina yang dapat menerima pengalihan.</p>';
    return action(staffActionText[kind], `staff-action-${kind}`, kind === 'close' ? 'danger' : '');
  }).join('')}</div>`;
}

function changeStatus(report, status) {
  if (report.status === status) return;
  report.status = status;
  report.history.push(status);
}

function openStaffDialog(kind) {
  if (!staffDetail?.actions.includes(kind) || main.querySelector('dialog')) return;
  const candidates = kind === 'escalate' ? staffDetail.escalationAssignees : staffDetail.assignees;
  const assigning = kind === 'assign' || kind === 'escalate';
  const label = {
    escalate: 'Alasan pengalihan (internal)', close: 'Alasan yang dapat dibaca pelapor', resolve: 'Hasil yang dapat dibaca pelapor',
    'request-info': 'Pertanyaan yang dapat dibaca pelapor', note: 'Catatan untuk petugas saja',
  }[kind];
  const textField = ['request-info', 'note'].includes(kind) ? 'text' : 'reason';
  main.insertAdjacentHTML('beforeend', `<dialog aria-labelledby="dialog-title"><form id="staff-action-form" data-kind="${kind}">
      <h2 id="dialog-title">${staffActionText[kind]}</h2>
      ${assigning ? `<div class="field"><label for="staff-assignee">Penanggung jawab</label><div class="select"><select id="staff-assignee" name="assigneeId" required><option value="">Pilih petugas</option>${candidates.map(person => `<option value="${escape(person.id)}">${escape(person.username)}</option>`).join('')}</select></div></div>` : ''}
      ${label ? field(textField, label, '', { type: 'textarea', required: true, max: 1600 }) : ''}
      <p class="error" role="alert" hidden></p>
      <div class="actions">${action('Batal', 'cancel-dialog', 'secondary')}<button class="button">Simpan tindakan</button></div>
    </form></dialog>`);
  const dialog = main.querySelector('dialog');
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.showModal();
}


function announce(message) {
  announcement.textContent = message;
}

function syncDraft(form) {
  if (!form) return;
  const values = new FormData(form);
  for (const key of ['type', 'name', 'reporterCode', 'date', 'location', 'category', 'story', 'explanation']) {
    if (values.has(key)) draft[key] = String(values.get(key));
  }
  if (step === 1) {
    draft.approximate = values.has('approximate');
    draft.parties.forEach((person, index) => {
      person.kind = String(values.get(`kind-${index}`) || '');
      person.unknown = values.has(`unknown-${index}`);
      person.identity = String(values.get(`identity-${index}`) || '');
    });
  }
  if (step === 3) draft.confirmed = values.has('confirmed');
}

function textIsValid(control) {
  if (control.required && typeof control.value === 'string' && !control.value.trim()) {
    control.setCustomValidity('Isi kolom ini sebelum melanjutkan.');
    control.reportValidity();
    return false;
  }
  return true;
}

async function fetchApi(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new Error('Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.');
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw Object.assign(new Error(error.message || 'Permintaan belum berhasil. Coba lagi.'), { status: response.status });
  }
  return response;
}

function postJson(path, data) {
  return fetchApi(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
}

function randomRequestKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
}

function clearStaffReports() {
  staffViewVersion += 1;
  staffQueue = undefined;
  staffDetail = undefined;
  selected = undefined;
  caseFilter = '';
  queuePage = 1;
  staffLoading = false;
}

async function loadStaffReports(reportId, { focus = true, restoreFilter = false } = {}) {
  if (activePage !== 'portal' || !staffRole) return;
  const current = ++staffViewVersion;
  selected = reportId;
  staffLoading = true;
  staffMessage = '';
  staffDetail = undefined;
  staffQueue = undefined;
  show(false);

  const params = new URLSearchParams({ page: queuePage });
  if (caseFilter) params.set('status', caseFilter);
  const path = reportId ? `api/staff/reports/${encodeURIComponent(reportId)}` : `api/staff/reports?${params}`;
  try {
    const data = await (await fetchApi(path)).json();
    if (current !== staffViewVersion) return;
    if (reportId) staffDetail = data;
    else staffQueue = data;
  } catch (error) {
    if (current !== staffViewVersion) return;
    if (error.status === 401) {
      staffRole = undefined;
      staffUsername = undefined;
      clearStaffReports();
      go('petugas');
      return;
    }
    staffMessage = error.message;
  } finally {
    if (current === staffViewVersion) {
      staffLoading = false;
      if (activePage === 'portal') {
        show(focus);
        if (restoreFilter) main.querySelector('#case-filter')?.focus();
      }
    }
  }
}

async function sendStaffAction(control, payload, feedback) {
  if (control.disabled || !staffDetail) return;
  const reportId = staffDetail.id;
  control.disabled = true;
  if (feedback) feedback.hidden = true;
  try {
    await postJson(`api/staff/reports/${encodeURIComponent(reportId)}/actions`, payload);
    main.querySelector('dialog')?.close();
    announce('Tindakan disimpan.');
    if (activePage !== 'portal' || selected !== reportId) return;
    const transfers = payload.action === 'escalate' || (payload.action === 'assign' && staffRole === 'admin');
    await loadStaffReports(transfers ? undefined : reportId);
  } catch (error) {
    if (error.status === 401) {
      staffRole = undefined;
      staffUsername = undefined;
      clearStaffReports();
      go('petugas');
    } else if (feedback?.isConnected) {
      feedback.textContent = error.message;
      feedback.hidden = false;
    } else if (activePage === 'portal' && selected === reportId) {
      staffMessage = error.message;
      show(false);
    }
  } finally {
    control.disabled = false;
  }
}

async function downloadStaffEvidence(control, file) {
  if (!file || !staffDetail || control.disabled) return;
  const reportId = staffDetail.id;
  control.disabled = true;
  try {
    const response = await fetchApi(`api/staff/reports/${encodeURIComponent(reportId)}/attachments/${encodeURIComponent(file.id)}`);
    downloadFile(await response.blob(), file.filename);
    announce('Gambar bukti siap diunduh.');
  } catch (error) {
    if (activePage === 'portal' && selected === reportId) {
      staffMessage = error.message;
      show(false);
    }
  } finally {
    control.disabled = false;
    if (control.isConnected) control.focus();
  }
}

async function restoreStaffSession() {
  if (checkingStaffSession) {
    show(false);
    return;
  }
  checkingStaffSession = true;
  staffMessage = '';
  show(false);
  try {
    const account = await (await fetchApi('api/staff/session')).json();
    staffRole = account.role;
    staffUsername = account.username;
  } catch (error) {
    staffRole = undefined;
    staffUsername = undefined;
    clearStaffReports();
    if (error.status !== 401) staffMessage = error.message;
  } finally {
    checkingStaffSession = false;
  }
  if (staffRole && activePage === 'petugas') go('portal');
  else if (staffRole && activePage === 'portal') void loadStaffReports(selected);
  else if (['petugas', 'portal'].includes(activePage)) show();
  else document.querySelector('#staff-nav-link').href = staffRole ? '#portal' : '#petugas';
}

async function loginStaff(form, data) {
  const button = form.querySelector('button[type="submit"], button:not([type])');
  if (button.disabled) return;
  const progress = form.querySelector('#staff-progress');
  const feedback = form.querySelector('#staff-error');
  button.disabled = true;
  feedback.hidden = true;
  progress.hidden = false;
  try {
    const account = await (await postJson('api/staff/login', {
      username: data.get('username'), password: data.get('password'),
    })).json();
    staffRole = account.role;
    staffUsername = account.username;
    staffMessage = '';
    clearStaffReports();
    if (activePage === 'portal') void loadStaffReports();
    else if (activePage === 'petugas') go('portal');
    else document.querySelector('#staff-nav-link').href = '#portal';
  } catch (error) {
    feedback.textContent = error.message;
    feedback.hidden = false;
    const password = form.querySelector('#password');
    password.value = '';
    password.focus();
  } finally {
    button.disabled = false;
    progress.hidden = true;
  }
}

async function logoutStaff(control) {
  if (control.getAttribute('aria-disabled') === 'true') return;
  control.setAttribute('aria-disabled', 'true');
  try {
    await postJson('api/staff/logout', {});
    staffRole = undefined;
    staffUsername = undefined;
    staffMessage = '';
    clearStaffReports();
    go('petugas');
  } catch (error) {
    staffMessage = error.message;
    if (activePage === 'portal') show(false);
  } finally {
    control.removeAttribute('aria-disabled');
  }
}

async function handleReport(form) {
  if (sendingReport) return;
  syncDraft(form);
  if (step >= 2 && draft.files.length === 0) {
    if (step === 3) {
      step = 2;
      show();
    }
    showEvidenceError('Sertakan minimal satu gambar bukti sebelum melanjutkan.');
    main.querySelector('#evidence').focus();
    return;
  }
  if (step < 3) {
    step += 1;
    show();
    return;
  }
  requestKey ||= randomRequestKey();
  const body = new FormData();
  body.append('report', JSON.stringify({
    requestKey, reporterKind: draft.type === 'Asisten Laboratorium' ? 'assistant' : 'participant',
    reporterName: draft.name, reporterReference: draft.reporterCode,
    date: draft.date, approximate: draft.approximate, location: draft.location,
    category: categoryKeys[categories.indexOf(draft.category)], chronology: draft.story, description: draft.explanation,
    confirmed: draft.confirmed, parties: draft.parties.map(person => ({
      kind: person.kind === 'Asisten' ? 'assistant' : 'participant', identification: person.identity, unknown: person.unknown,
    })),
  }));
  for (const file of draft.files) body.append('images', file);
  sendingReport = true;
  submitError = '';
  show();
  try {
    submitted = await (await fetchApi('api/reports', { method: 'POST', body })).json();
    draft = newDraft();
    requestKey = undefined;
    step = 0;
  } catch (error) {
    submitError = `${error.message} Isian dan gambar masih ada di formulir.`;
    announce(submitError);
  } finally {
    sendingReport = false;
  }
  if (!submitError) go('diterima');
  else if (activePage === 'lapor') show();
}

function showEvidenceError(message) {
  const error = main.querySelector('#report-error');
  error.textContent = message;
  error.className = 'error';
  error.hidden = false;
  main.querySelector('#evidence').setAttribute('aria-invalid', 'true');
}

async function handleTracking(form, data) {
  const code = (data.get('tracking-code') ?? submitted?.code ?? '').trim().toUpperCase().replace(/^DEMO-/, '');
  if (code === trackingExample) {
    tracked = trackingSample;
    trackedCode = undefined;
    go('laporan');
    return;
  }
  const buttons = [...form.querySelectorAll('button')];
  if (buttons[0].disabled) return;
  const errorLabel = form.querySelector('#tracking-error');
  const progress = form.querySelector('#tracking-progress');
  errorLabel.hidden = true;
  progress.hidden = false;
  buttons.forEach(button => { button.disabled = true; });
  try {
    const result = await (await postJson('api/reports/track', { code })).json();
    if (!form.isConnected) return;
    tracked = result;
    trackedCode = code;
    go('laporan');
  } catch (error) {
    errorLabel.textContent = error.message;
    errorLabel.hidden = false;
    if (form.isConnected) form.querySelector('input, button').focus();
  } finally {
    buttons.forEach(button => { button.disabled = false; });
    progress.hidden = true;
  }
}

function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: filename });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function sendClarificationReply(form, data) {
  if (!trackedCode || !tracked?.pendingRequestId || form.getAttribute('aria-busy') === 'true') return;
  const files = [...form.querySelector('#reply-images').files];
  const errorLabel = form.querySelector('#reply-error');
  if (!validImages(files)) {
    errorLabel.textContent = 'Pilih maksimal lima gambar JPG, PNG, atau WebP, masing-masing maksimal 5 MiB.';
    errorLabel.hidden = false;
    form.querySelector('#reply-images').focus();
    return;
  }

  const requestId = tracked.pendingRequestId;
  if (replyAttempt?.id !== requestId) replyAttempt = { id: requestId, key: randomRequestKey() };
  const attempt = replyAttempt;
  const body = new FormData();
  body.append('reply', JSON.stringify({ code: trackedCode, requestId, requestKey: attempt.key, text: data.get('reply') }));
  for (const file of files) body.append('images', file);

  const controls = [...form.elements];
  const progress = form.querySelector('#reply-progress');
  controls.forEach(control => { control.disabled = true; });
  form.setAttribute('aria-busy', 'true');
  progress.hidden = false;
  errorLabel.hidden = true;
  try {
    const report = await (await fetchApi('api/reports/reply', { method: 'POST', body })).json();
    if (replyAttempt === attempt) replyAttempt = undefined;
    if (!form.isConnected) return;
    tracked = report;
    announce('Jawaban diterima dan status laporan diperbarui.');
    show();
  } catch (error) {
    errorLabel.textContent = `${error.message} Jawaban dan gambar tetap ada di formulir.`;
    errorLabel.hidden = false;
  } finally {
    controls.forEach(control => { control.disabled = false; });
    form.removeAttribute('aria-busy');
    progress.hidden = true;
  }
}

async function refreshTracking(control) {
  if (!trackedCode || control.disabled) return;
  const feedback = main.querySelector('#refresh-error');
  feedback.hidden = true;
  control.disabled = true;
  try {
    const report = await (await postJson('api/reports/track', { code: trackedCode })).json();
    if (!control.isConnected) return;
    tracked = report;
    announce('Status laporan diperbarui.');
    show();
  } catch (error) {
    feedback.textContent = error.message;
    feedback.hidden = false;
  } finally {
    control.disabled = false;
  }
}

function validImages(files, alreadySelected = 0) {
  return alreadySelected + files.length <= 5 && files.every(file =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size > 0 && file.size <= maxImageSize);
}

async function downloadEvidence(control, file) {
  if (!trackedCode || !file || control.disabled) return;
  const errorLabel = main.querySelector('#attachment-error');
  errorLabel.hidden = true;
  control.disabled = true;
  try {
    const response = await postJson('api/reports/attachment', { code: trackedCode, attachmentId: file.id });
    downloadFile(await response.blob(), file.filename);
    announce('Gambar bukti siap diunduh.');
  } catch (error) {
    errorLabel.textContent = error.message;
    errorLabel.hidden = false;
  } finally {
    control.disabled = false;
    if (control.isConnected) control.focus();
  }
}

document.addEventListener('input', event => {
  const input = event.target;
  if ('setCustomValidity' in input) input.setCustomValidity('');
  if (input.form?.id === 'report-form' && !['type', 'evidence'].includes(input.name || input.id) && !input.name?.startsWith('unknown-')) syncDraft(input.form);
});

document.addEventListener('change', event => {
  const input = event.target;
  if (input.id === 'case-filter') {
    caseFilter = input.value;
    queuePage = 1;
    void loadStaffReports(undefined, { focus: false, restoreFilter: true });
    return;
  }
  if (input.form?.id !== 'report-form') return;
  if (input.name === 'type' || input.name.startsWith('unknown-')) {
    const previousType = draft.type;
    const selector = `[name="${input.name}"]${input.name === 'type' ? ':checked' : ''}`;
    syncDraft(input.form);
    if (previousType !== draft.type) draft.reporterCode = '';
    show(false);
    main.querySelector(selector)?.focus();
  }
  if (input.id === 'evidence') {
    syncDraft(input.form);
    const files = [...input.files];
    if (!files.length) return;
    if (validImages(files, draft.files.length)) {
      draft.files.push(...files);
      show(false);
      main.querySelector('#evidence').focus();
      announce('Lampiran ditambahkan.');
    } else {
      input.value = '';
      showEvidenceError('Pilih maksimal lima gambar JPG, PNG, atau WebP, masing-masing maksimal 5 MiB.');
    }
  }
});

document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const textControls = form.querySelectorAll('textarea, input[type=text]');
  for (const control of textControls) if (!textIsValid(control)) return;
  const data = new FormData(form);
  if (form.id === 'report-form') void handleReport(form);
  if (form.id === 'tracking-form') void handleTracking(form, data);
  if (form.id === 'stored-reply-form') void sendClarificationReply(form, data);
  if (form.id === 'reply-form' && !trackedCode && tracked?.status === 'Perlu informasi') {
    tracked.messages.push({ author: 'Pelapor', text: String(data.get('reply')).trim() });
    changeStatus(tracked, 'Ditindaklanjuti');
    announce('Jawaban diterima di demo.');
    show();
  }
  if (form.id === 'staff-form') void loginStaff(form, data);
  if (form.id === 'staff-action-form') void sendStaffAction(form.querySelector('button:not([type])'),
    { action: form.dataset.kind, ...Object.fromEntries(data) }, form.querySelector('[role="alert"]'));
});

document.addEventListener('click', async event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  event.preventDefault();
  const name = control.dataset.action;
  if (activePage === 'lapor') {
    submitError = '';
    syncDraft(main.querySelector('#report-form'));
    if (name === 'previous') step -= 1;
    if (name.startsWith('edit-')) step = Number(name.slice(5));
    if (name === 'add-party') draft.parties.push({ kind: '', identity: '', unknown: false });
    if (name.startsWith('delete-party-')) draft.parties.splice(Number(name.slice(13)), 1);
    if (name.startsWith('delete-file-')) draft.files.splice(Number(name.slice(12)), 1);
    show(name === 'previous' || name.startsWith('edit-'));
    if (name === 'add-party') main.querySelector(`#kind-${draft.parties.length - 1}`)?.focus();
    if (name.startsWith('delete-party-')) main.querySelector('[data-action="add-party"]')?.focus();
    if (name.startsWith('delete-file-')) main.querySelector('#evidence')?.focus();
  }
  if (name.startsWith('download-evidence-')) {
    const index = Number(name.slice('download-evidence-'.length));
    await downloadEvidence(control, tracked?.attachments?.[index]);
  }
  if (name === 'refresh-tracking') await refreshTracking(control);
  if (name === 'example-code') {
    const input = main.querySelector('#tracking-code');
    input.value = trackingExample;
    input.focus();
  }
  if (name === 'copy') {
    const status = main.querySelector('#copy-status');
    try {
      await navigator.clipboard.writeText(submitted.code);
      status.textContent = 'Kode disalin.';
    } catch {
      status.textContent = 'Pilih teks kode untuk menyalin manual, atau unduh kode.';
    }
  }
  if (name === 'download') {
    downloadFile(new Blob([`LaporLab\n${submitted.code}\nSimpan kode ini dan jangan bagikan.\n`], { type: 'text/plain' }), 'laporlab-kode.txt');
  }
  if (name === 'queue') await loadStaffReports();
  if (name === 'reload-staff') await loadStaffReports(selected);
  if (name === 'queue-next' || name === 'queue-prev') {
    queuePage += name === 'queue-next' ? 1 : -1;
    await loadStaffReports();
  }
  if (name === 'leave') await logoutStaff(control);
  if (name.startsWith('open-')) await loadStaffReports(name.slice(5));
  if (name === 'cancel-dialog') main.querySelector('dialog')?.close();
  if (name.startsWith('staff-file-')) await downloadStaffEvidence(control, staffDetail?.files[Number(name.slice(11))]);
  if (name.startsWith('staff-action-')) {
    const kind = name.slice('staff-action-'.length);
    if (kind === 'verify') await sendStaffAction(control, { action: kind });
    else openStaffDialog(kind);
  }
});

function renderRoute(focus = true) {
  if (['#petugas', '#portal'].includes(location.hash)) void restoreStaffSession();
  else show(focus);
}

window.addEventListener('hashchange', renderRoute);
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') === 'false'));
});
document.querySelector('.topbar').addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menu.setAttribute('aria-expanded', 'false');
    menu.focus();
  }
});
document.querySelector('#main-nav').addEventListener('click', event => {
  if (event.target.closest('a')?.hash === location.hash) {
    menu.setAttribute('aria-expanded', 'false');
    if (menu.offsetWidth) menu.focus();
  }
});
renderRoute(false);
