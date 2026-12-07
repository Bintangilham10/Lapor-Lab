const main = document.querySelector('#main-content');
const announcement = document.querySelector('#announcement');
const menu = document.querySelector('.menu-toggle');
const categories = ['Dugaan suap atau imbalan', 'Manipulasi presensi', 'Manipulasi nilai', 'Pelanggaran integritas lainnya'];
const roles = { admin: 'Administrator Lab', inti: 'Divisi Inti', pembina: 'Dosen Pembina' };
const demoPassword = 'laporlab-demo';
const parties = ['Asisten', 'Praktikan'];
const demoCoreAssistant = { name: 'Koordinator Demo', code: 'AST-03' };
const trackingExample = '7Q4M-9R2X-6W8N';
const steps = ['Pelapor', 'Kejadian', 'Bukti', 'Tinjau'];

let step = 0;
let draft = newDraft();
let submitted;
let tracked;
let staffRole;
let selected;
let caseFilter = '';
let activePage;

function newDraft() {
  return { type: '', name: '', reporterCode: '', date: '', approximate: false, location: '', category: '', story: '', explanation: '', confirmed: false, files: [], parties: [{ kind: '', identity: '', unknown: false }] };
}

const cases = [
  makeCase('SIM-001', 'Diverifikasi', 'Manipulasi presensi', [
    { kind: 'Asisten', identity: 'Asisten A (AST-01)' },
    { kind: 'Praktikan', identity: 'Praktikan B' }
  ]),
  makeCase('SIM-002', 'Perlu informasi', 'Dugaan suap atau imbalan', [
    { kind: 'Asisten', identity: 'Asisten B (AST-02)' }
  ], 'inti'),
  makeCase('SIM-004', 'Ditindaklanjuti', 'Dugaan suap atau imbalan', [
    { kind: 'Asisten', identity: demoCoreAssistant.name }
  ], 'pembina')
];
cases[1].code = trackingExample;
cases[1].resumeStatus = 'Ditindaklanjuti';
cases[1].history.unshift('Diverifikasi');
cases[1].messages.push({ author: 'Divisi Inti', text: 'Mohon tambahkan sesi praktikum dan jelaskan bagaimana Anda mengetahui kejadian tersebut.' });

function makeCase(id, status, category, people, assigned = null) {
  const report = {
    ...newDraft(), type: 'Praktikan', date: '2026-12-01',
    location: 'Ruang praktikum demo, sesi pagi', category, parties: people, files: ['bukti-simulasi.png'],
    story: 'Dalam simulasi ini, pelapor mengetahui dugaan pelanggaran terkait hasil praktikum.',
    explanation: 'Jadwal sesi dapat diperiksa untuk meminta klarifikasi.',
    id, status, assigned, messages: [], notes: [], history: ['Diterima']
  };
  if (status !== 'Diterima') report.history.push(status);
  return report;
}

function needsEscalation(report) {
  const identifiers = [demoCoreAssistant.name, demoCoreAssistant.code, `${demoCoreAssistant.name} (${demoCoreAssistant.code})`].map(value => value.toLowerCase());
  return report.parties.some(person => person.kind === 'Asisten' && identifiers.includes(person.identity.trim().toLowerCase()));
}

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function field(name, label, value = '', options = {}) {
  const { type = 'text', required = false, placeholder = '', help = '', max = 160 } = options;
  const attrs = `id="${name}" name="${name}" ${required ? 'required' : ''} ${help ? `aria-describedby="${name}-hint"` : ''}`;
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
  const inPortal = activePage === 'portal' && Boolean(staffRole);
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
    <aside class="panel dark"><h2>Simpan kode rahasia</h2><p>Kode dipakai untuk melihat status dan menjawab klarifikasi. Simpan sebelum menutup halaman. Kode demo berlaku selama tab ini tetap terbuka.</p>${link('Buat laporan', 'lapor', 'secondary')}</aside>
  </div></div>`;
}

function reportForm() {
  const titles = ['Buat laporan', 'Ceritakan kejadian', 'Tambahkan informasi pendukung', 'Periksa laporan'];
  const fields = [reporterFields, incidentFields, evidenceFields, reviewFields];
  return `<div class="content"><h1>${titles[step]}</h1>
  <ol class="steps" aria-label="Langkah formulir">${steps.map((label, index) => `<li ${index === step ? 'aria-current="step"' : index < step ? 'class="done"' : ''}><span>${index + 1}</span>${label}</li>`).join('')}</ol>
  <div class="form-layout">
    <form class="panel" id="report-form">${fields[step]()}<div id="report-error" role="alert" hidden></div>
      <div class="actions">${step ? action('Kembali', 'previous', 'secondary') : link('Kembali', 'beranda', 'secondary')}
        <button class="button" type="submit">${['Lanjut ke kejadian', 'Lanjut ke bukti', 'Tinjau laporan', 'Kirim laporan demo'][step]}</button></div>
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
      <p class="hint" id="evidence-hint">Sertakan minimal satu gambar JPG, PNG, atau WebP. Demo mencatat nama berkas di tab ini.</p>
      <input type="file" id="evidence" accept="image/jpeg,image/png,image/webp" multiple aria-required="true" aria-describedby="evidence-hint report-error">
    </div>
    <ul class="files" aria-label="Lampiran dipilih">${draft.files.map((file, index) =>
      `<li><span>${escape(file)}</span>${action(`Hapus lampiran ${index + 1}`, `delete-file-${index}`, 'secondary')}</li>`).join('')}</ul>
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
    ['Informasi pendukung', report.explanation], ['Lampiran', report.files.join(', ') || 'Tanpa gambar']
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
  return `<div class="content narrow"><section class="panel stack"><h1>Laporan demo diterima</h1>
    <p>Simpan kode ini untuk melihat perkembangan. Data simulasi tersedia selama tab ini terbuka tanpa dimuat ulang.</p>
    <code class="code" id="report-code">${submitted.code}</code>
    <div class="actions">${action('Salin kode', 'copy', 'secondary')}${action('Unduh kode', 'download', 'secondary')}</div>
    <p id="copy-status" role="status"></p>
    <p class="hint">Dalam penggunaan nyata, siapa pun yang memiliki kode dapat mengakses laporan tersebut.</p>
    <div class="actions">${action('Lihat perkembangan', 'track-submitted')}${link('Kembali ke beranda', 'beranda', 'secondary')}</div>
  </section></div>`;
}

function lacak() {
  return `<div class="content narrow"><section class="panel"><h1>Lacak laporan</h1>
    <p>Masukkan kode pelacakan yang disimpan setelah mengirim laporan.</p>
    <form id="tracking-form">${field('tracking-code', 'Kode pelacakan (wajib)', '', { required: true, max: 50 })}
      <p class="error" id="tracking-error" role="alert" hidden></p>
      <div class="actions"><button class="button">Lacak laporan</button>${action('Gunakan kode contoh', 'example-code', 'secondary')}</div>
    </form></section></div>`;
}

function badge(status) {
  const tone = status === 'Perlu informasi' ? 'wait' : status === 'Diverifikasi' ? 'review' : '';
  return `<span class="badge ${tone}">${escape(status)}</span>`;
}

function thread(report) {
  if (!report.messages.length) return '<p class="muted">Belum ada pesan untuk pelapor.</p>';
  return report.messages.map(message => `<div class="message"><strong>${escape(message.author)}</strong><p>${escape(message.text)}</p></div>`).join('');
}

function unavailable(message, page, label) {
  return `<div class="content narrow"><section class="panel"><h1>${escape(message)}</h1>${link(label, page)}</section></div>`;
}

function trackDetail() {
  if (!tracked) return unavailable('Masukkan kode untuk membuka laporan.', 'lacak', 'Lacak laporan');
  return `<div class="content"><p class="demo-note">Data simulasi</p><h1>Perkembangan laporan</h1>
    <p>${badge(tracked.status)}</p>
    <div class="case-layout"><section class="panel stack"><h2>Pesan dari petugas</h2>${thread(tracked)}
      ${tracked.status === 'Perlu informasi' ? `<form id="reply-form">${field('reply', 'Keterangan tambahan (wajib)', '', { type: 'textarea', required: true, max: 1600 })}<div><button class="button">Kirim jawaban</button></div></form>` : ''}
      ${tracked.outcome ? `<section class="notice"><h2>Hasil penanganan</h2><p>${escape(tracked.outcome)}</p></section>` : ''}
      <details><summary>Ringkasan laporan</summary>${summary(tracked)}</details>
    </section><aside class="panel"><h2>Riwayat penanganan</h2><ol class="timeline">${tracked.history.map(status => `<li>${escape(status)}</li>`).join('')}</ol></aside></div>
  </div>`;
}

function staffEntry() {
  return `<div class="content"><div class="back-nav">${link('Kembali ke beranda', 'beranda', 'secondary')}</div><div class="form-layout">
    <section class="panel dark"><h2>Penanganan laporan</h2><p>Administrator memeriksa kelengkapan, Divisi Inti menindaklanjuti, dan dosen pembina menangani eskalasi.</p></section>
    <section class="panel stack"><h1>Masuk ke portal petugas</h1>
      <form id="staff-form" autocomplete="off">
        ${field('username', 'Username', '', { required: true, max: 40 })}
        ${field('password', 'Password', '', { type: 'password', required: true, max: 100 })}
        <p class="error" id="staff-error" role="alert" hidden></p>
        <div><button class="button">Masuk</button></div>
      </form>
      <details><summary>Akun simulasi</summary>
        <p>Gunakan username sesuai peran dan password <code>${demoPassword}</code>.</p>
        <ul>${Object.entries(roles).map(([username, role]) => `<li>${role}: <code>${username}</code></li>`).join('')}</ul>
      </details>
    </section>
  </div></div>`;
}

function visibleCases() {
  return cases.filter(report => {
    if (staffRole === 'admin') {
      return !report.assigned || report.assigned === 'admin';
    }
    return report.assigned === staffRole;
  });
}

function portal() {
  if (!staffRole) return staffEntry();
  const report = visibleCases().find(item => item.id === selected);
  return `<div class="portal">
    <aside class="portal-sidebar">
      <a href="#beranda" class="brand">LaporLab</a>
      <p>Laboratorium Demo<br>${roles[staffRole]}</p>
      <nav aria-label="Navigasi petugas">
        <a href="#portal" data-action="queue" ${report ? '' : 'aria-current="page"'}>Antrean laporan</a>
        <a href="#petugas" data-action="leave">Keluar</a>
      </nav>
      <p>Akun simulasi</p>
    </aside>
    <div class="portal-main">
      <div class="back-nav">${report ? action('Kembali ke antrean', 'queue', 'secondary') : link('Kembali ke beranda', 'beranda', 'secondary')}</div>
      ${report ? caseDetail(report) : queue()}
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
      ${select('case-filter', 'Saring berdasarkan status', ['Diterima', 'Diverifikasi', 'Perlu informasi', 'Ditindaklanjuti', 'Selesai', 'Ditutup tanpa tindak lanjut'], caseFilter, false)}
      <div id="queue-results" aria-live="polite">${queueResults()}</div>
    </section>`;
}

function queueResults() {
  const reports = visibleCases().filter(report => !caseFilter || report.status === caseFilter);
  if (!reports.length) return `<p class="muted">${caseFilter ? 'Tidak ada laporan yang cocok dengan filter ini.' : 'Belum ada laporan dalam antrean ini.'}</p>`;
  return `<ul class="queue">${reports.map(report => `<li>
    <div><small class="muted">${report.id}</small><strong>${escape(report.category)}</strong></div>
    ${badge(report.status)}<span class="hint">${escape(report.assignee || 'Belum ditugaskan')}</span>
    <button type="button" class="button secondary" data-action="open-${report.id}" aria-label="Buka laporan ${report.id}">Buka laporan</button>
  </li>`).join('')}</ul>`;
}

function caseDetail(report) {
  const closed = Boolean(report.outcome);
  const waiting = report.status === 'Perlu informasi';
  const escalation = needsEscalation(report);
  return `<p class="demo-note">Laboratorium Demo · Data simulasi</p><h1>Laporan ${report.id}</h1>
    <p>${badge(report.status)}</p>
    ${escalation ? '<p class="notice warning">Pihak terlapor mencakup anggota Divisi Inti. Penanganan dialihkan ke dosen pembina setelah pemeriksaan awal.</p>' : ''}
    <div class="case-layout">
      <section class="panel stack"><h2>Kronologi dan bukti</h2>${summary(report, false)}
      <h2>Pesan untuk pelapor</h2>${thread(report)}
      <h2>Catatan internal</h2>
      ${report.notes.length ? report.notes.map(note => `<p class="message">${escape(note)}</p>`).join('') : '<p class="muted">Belum ada catatan internal.</p>'}
      ${closed ? `<h2>Hasil penanganan</h2><p class="message">${escape(report.outcome)}</p>` : ''}</section>
      <aside class="panel stack"><h2>Tindakan petugas</h2>
        <p class="hint">Penanggung jawab utama<br><strong>${escape(report.assignee || 'Belum ditugaskan')}</strong></p>
        ${closed ? '<p class="muted">Penanganan laporan ini sudah ditutup.</p>' : staffActions(report, waiting, escalation)}
      </aside>
    </div>`;
}

function staffActions(report, waiting, escalation) {
  return `<div class="form-fields">
    ${staffRole === 'admin' && report.status === 'Diterima' ? action('Mulai verifikasi', 'verify') : ''}
    ${waiting ? '<p class="notice warning">Menunggu jawaban pelapor.</p>' : action('Minta informasi', 'ask', 'secondary')}
    ${staffRole === 'admin' && report.status === 'Diverifikasi' ? action(escalation ? 'Teruskan ke pembina' : 'Teruskan ke Divisi Inti', 'forward') : ''}
    ${staffRole !== 'admin' ? action('Catat tindak lanjut', 'note', 'secondary') : ''}
    ${staffRole === 'admin' ? action('Tutup administratif', 'close-case', 'danger') : waiting ? '' : action('Selesaikan penanganan', 'resolve')}
  </div>`;
}

function changeStatus(report, status) {
  if (report.status === status) return;
  report.status = status;
  report.history.push(status);
}

function openStaffDialog(kind) {
  const report = visibleCases().find(item => item.id === selected);
  if (!report || report.outcome) return;
  const descriptions = {
    ask: ['Minta informasi', 'Pertanyaan ini dapat dibaca pelapor.', 'Kirim pertanyaan'],
    note: ['Catat tindak lanjut', 'Catatan ini hanya untuk tampilan petugas dalam demo.', 'Simpan catatan'],
    'close-case': ['Tutup administratif', 'Jelaskan alasan penutupan, misalnya duplikat atau di luar lingkup. Pelapor dapat membacanya.', 'Tutup laporan'],
    resolve: ['Selesaikan penanganan', 'Tulis hasil yang dapat dibaca pelapor.', 'Simpan hasil']
  };
  const [title, help, submit] = descriptions[kind];
  main.insertAdjacentHTML('beforeend', `<dialog aria-labelledby="dialog-title"><form id="staff-action-form" data-kind="${kind}">
      <h2 id="dialog-title">${title}</h2><p>${help}</p>
      ${field('staff-text', 'Keterangan (wajib)', '', { type: 'textarea', required: true, max: 1600 })}
      <div class="actions">${action('Batal', 'cancel-dialog', 'secondary')}<button class="button">${submit}</button></div>
    </form></dialog>`);
  const dialog = main.querySelector('dialog');
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.showModal();
}

function saveStaffAction(form, data) {
  const report = visibleCases().find(item => item.id === selected);
  const value = String(data.get('staff-text')).trim();
  if (!report || report.outcome || !value) return;
  switch (form.dataset.kind) {
    case 'ask':
      report.resumeStatus = report.status;
      report.messages.push({ author: roles[staffRole], text: value });
      changeStatus(report, 'Perlu informasi');
      break;
    case 'note':
      report.notes.push(value);
      report.assignee ||= staffRole === 'pembina' ? 'Pembina Demo' : 'Koordinator Demo';
      break;
    case 'close-case':
    case 'resolve':
      report.outcome = value;
      changeStatus(report, form.dataset.kind === 'resolve' ? 'Selesai' : 'Ditutup tanpa tindak lanjut');
      break;
  }
  form.closest('dialog').close();
  announce('Tindakan disimpan di demo.');
  show();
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

function handleReport(form) {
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
  const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), part => part.toString(16).padStart(2, '0')).join('').toUpperCase();
  submitted = { ...draft, code, id: `SIM-${String(cases.length + 2).padStart(3, '0')}`, status: 'Diterima', assigned: null, messages: [], notes: [], history: ['Diterima'] };
  cases.push(submitted);
  draft = newDraft();
  step = 0;
  go('diterima');
}

function showEvidenceError(message) {
  const error = main.querySelector('#report-error');
  error.textContent = message;
  error.className = 'error';
  error.hidden = false;
  main.querySelector('#evidence').setAttribute('aria-invalid', 'true');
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
    main.querySelector('#queue-results').innerHTML = queueResults();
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
    const valid = files.every(file => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type));
    if (valid) {
      draft.files = [...new Set([...draft.files, ...files.map(file => file.name)])];
      show(false);
      main.querySelector('#evidence').focus();
      announce('Lampiran ditambahkan.');
    } else {
      input.value = '';
      showEvidenceError('Pilih gambar JPG, PNG, atau WebP.');
    }
  }
});

document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const textControls = form.querySelectorAll('textarea, input[type=text]');
  for (const control of textControls) if (!textIsValid(control)) return;
  const data = new FormData(form);
  if (form.id === 'report-form') handleReport(form);
  if (form.id === 'tracking-form') {
    const code = String(data.get('tracking-code')).trim().toUpperCase().replace(/^DEMO-/, '');
    tracked = cases.find(report => report.code && report.code === code);
    if (tracked) go('laporan');
    else {
      const error = form.querySelector('#tracking-error');
      error.textContent = 'Kode tidak ditemukan. Periksa kembali kode yang Anda simpan.';
      error.hidden = false;
      form.querySelector('input').focus();
    }
  }
  if (form.id === 'reply-form' && tracked?.status === 'Perlu informasi') {
    tracked.messages.push({ author: 'Pelapor', text: String(data.get('reply')).trim() });
    changeStatus(tracked, tracked.resumeStatus || 'Diverifikasi');
    announce('Jawaban diterima di demo.');
    show();
  }
  if (form.id === 'staff-form') {
    const username = String(data.get('username')).trim().toLowerCase();
    if (!Object.hasOwn(roles, username) || data.get('password') !== demoPassword) {
      const error = form.querySelector('#staff-error');
      error.textContent = 'Username atau password salah. Periksa akun simulasi yang tersedia.';
      error.hidden = false;
      form.querySelector('#password').focus();
      return;
    }
    staffRole = username;
    selected = undefined;
    caseFilter = '';
    go('portal');
  }
  if (form.id === 'staff-action-form') saveStaffAction(form, data);
});

document.addEventListener('click', async event => {
  const control = event.target.closest('[data-action]');
  if (!control) return;
  event.preventDefault();
  const name = control.dataset.action;
  if (activePage === 'lapor') {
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
  if (name === 'track-submitted') { tracked = submitted; go('laporan'); }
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
    const url = URL.createObjectURL(new Blob([`LaporLab (demo)\n${submitted.code}\nKode berlaku selama tab demo tidak dimuat ulang.\n`], { type: 'text/plain' }));
    const download = Object.assign(document.createElement('a'), { href: url, download: 'laporlab-kode-demo.txt' });
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (name === 'queue') { selected = undefined; go('portal'); }
  if (name === 'leave') { staffRole = undefined; selected = undefined; go('petugas'); }
  if (name.startsWith('open-')) { selected = name.slice(5); show(); }
  if (name === 'cancel-dialog') main.querySelector('dialog').close();
  if (['ask', 'note', 'close-case', 'resolve'].includes(name)) openStaffDialog(name);
  if (name === 'verify' || name === 'forward') {
    const report = visibleCases().find(item => item.id === selected);
    if (!report || staffRole !== 'admin') return;
    if (name === 'verify' && report.status === 'Diterima') changeStatus(report, 'Diverifikasi');
    if (name === 'forward' && report.status === 'Diverifikasi') {
      const escalate = needsEscalation(report);
      report.assigned = escalate ? 'pembina' : 'inti';
      report.assignee = escalate ? 'Pembina Demo' : 'Koordinator Demo';
      changeStatus(report, 'Ditindaklanjuti');
      selected = undefined;
      announce(escalate ? 'Laporan diteruskan ke pembina.' : 'Laporan diteruskan ke Divisi Inti.');
    }
    show();
  }
});

window.addEventListener('hashchange', show);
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
show(false);
