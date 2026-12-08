const main = document.querySelector('#main-content');
const announcement = document.querySelector('#announcement');
const menu = document.querySelector('.menu-toggle');
const categories = ['Dugaan suap atau imbalan', 'Manipulasi presensi', 'Manipulasi nilai', 'Pelanggaran integritas lainnya'];
const categoryNotes = [
  'Uang, barang, atau jasa yang diminta atau diberikan sebagai ganti kehadiran atau nilai',
  'Kehadiran dicatat padahal praktikan tidak hadir, atau dihapus padahal praktikan hadir',
  'Nilai tugas, tes, atau laporan diubah tanpa dasar penilaian yang semestinya',
  'Perbuatan lain yang merusak kejujuran praktikum, misalnya joki laporan atau kebocoran soal tes',
];
const roles = { admin: 'Administrator Lab', inti: 'Divisi Inti', pembina: 'Dosen Pembina' };
const roleNotes = {
  admin: 'Memeriksa kelengkapan laporan dan menentukan jalur penanganan',
  inti: 'Menindaklanjuti laporan yang diteruskan dan mencatat hasilnya',
  pembina: 'Menangani laporan yang dialihkan karena konflik kepentingan',
};
const parties = ['Asisten', 'Praktikan'];
const trackingExample = '7Q4M-9R2X-6W8N';
const categoryKeys = ['bribery', 'attendance', 'grades', 'other'];
const reportStatuses = {
  received: 'Diterima', under_review: 'Diverifikasi', needs_information: 'Perlu informasi',
  in_progress: 'Ditindaklanjuti', resolved: 'Selesai', closed_without_action: 'Ditutup tanpa tindak lanjut',
};
const statusNotes = {
  received: 'Laporan berhasil dikirim',
  under_review: 'Kelengkapan dan kejelasan sedang diperiksa',
  needs_information: 'Menunggu klarifikasi atau bukti tambahan dari pelapor',
  in_progress: 'Divisi Inti atau dosen pembina sedang menangani',
  resolved: 'Penanganan selesai dan hasil dicatat',
  closed_without_action: 'Proses tidak dilanjutkan dengan alasan tercatat',
};
const filterLabels = { '': 'Semua', ...reportStatuses, closed_without_action: 'Ditutup' };
const stages = ['received', 'under_review', 'in_progress', 'resolved'];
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
let viewKey;
let entranceDue = false;
let entranceTimer;
const previews = new Map();

function newDraft() {
  return { type: '', name: '', reporterCode: '', date: '', approximate: false, location: '', category: '', story: '', explanation: '', confirmed: false, files: [], parties: [{ kind: '', identity: '', unknown: false }] };
}

// Skenario simulasi untuk tombol "Gunakan kode contoh", berbentuk sama dengan respons API pelacakan.
const trackingSample = {
  status: 'needs_information', category: 'bribery', date: '2026-12-01', approximate: false, outcome: null,
  pendingRequestId: 'contoh',
  history: [
    { status: 'received', changedAt: '2026-12-01T02:14:00Z' },
    { status: 'under_review', changedAt: '2026-12-01T06:40:00Z' },
    { status: 'in_progress', changedAt: '2026-12-02T03:05:00Z' },
    { status: 'needs_information', changedAt: '2026-12-03T04:30:00Z' },
  ],
  messages: [{ author: 'staff', text: 'Mohon tambahkan sesi praktikum dan jelaskan bagaimana Anda mengetahui kejadian tersebut.', createdAt: '2026-12-03T04:30:00Z' }],
  attachments: [{ filename: 'bukti-simulasi.png' }],
};

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

const icon = (name, extra = '') => `<svg class="icon${extra ? ` ${extra}` : ''}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
const brand = () => '<svg class="brand-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#brand"></use></svg>';

function field(name, label, value = '', options = {}) {
  const { type = 'text', required = false, optional = false, placeholder = '', help = '', max = 160, autocomplete = '', counter = false } = options;
  const attrs = `id="${name}" name="${name}"${required ? ' required' : ''}${help ? ` aria-describedby="${name}-hint"` : ''}${autocomplete ? ` autocomplete="${autocomplete}"` : ''}`;
  const hint = help ? `<p class="field-hint" id="${name}-hint">${escape(help)}</p>` : '';
  const control = type === 'textarea'
    ? `<textarea ${attrs} maxlength="${max}" placeholder="${escape(placeholder)}"${counter ? ` data-counter="${name}-count"` : ''}>${escape(value)}</textarea>`
    : `<input ${attrs} type="${type}" maxlength="${max}" value="${escape(value)}" placeholder="${escape(placeholder)}">`;
  const count = counter ? `<span class="field-count" id="${name}-count" aria-hidden="true">${String(value).length}/${max}</span>` : '';
  return `<div class="field"><div class="field-label"><label for="${name}">${label}</label>${optional ? '<span class="field-tag">Opsional</span>' : ''}</div>${hint}${control}${count}</div>`;
}

function select(name, label, items, value = '', required = true) {
  const options = items.map(item => `<option${value === item ? ' selected' : ''}>${escape(item)}</option>`).join('');
  return `<div class="field"><div class="field-label"><label for="${name}">${label}</label></div><div class="select"><select id="${name}" name="${name}" ${required ? 'required' : ''}><option value="">Pilih</option>${options}</select>${icon('chevron-down')}</div></div>`;
}

function action(label, name, style = '', lead = '', extra = '') {
  return `<button type="button" class="button ${style}" data-action="${name}"${extra}>${lead ? icon(lead) : ''}${label}</button>`;
}

function link(label, page, style = '', lead = '', trail = '') {
  return `<a class="button ${style}" href="#${page}">${lead ? icon(lead) : ''}${label}${trail ? icon(trail) : ''}</a>`;
}

function go(page) {
  if (location.hash === `#${page}`) show();
  else location.hash = page;
}

function viewKeyFor(page) {
  if (page === 'lapor') return `lapor:${step}`;
  if (page === 'portal') return `portal:${staffRole ? selected ?? 'antrean' : 'masuk'}`;
  if (page === 'laporan') return `laporan:${trackedCode ?? 'contoh'}`;
  if (page === 'diterima') return `diterima:${submitted?.code ?? ''}`;
  return page;
}

function waitingView() {
  if (activePage === 'lapor') return sendingReport;
  if (activePage === 'petugas') return checkingStaffSession;
  if (activePage === 'portal') return checkingStaffSession || (Boolean(staffRole && selected) && !staffDetail && staffLoading);
  return false;
}

// Entrance halaman hanya diputar sekali per tampilan, bukan setiap render ulang.
function markEntrance(key, waiting) {
  if (key !== viewKey) {
    viewKey = key;
    entranceDue = true;
  }
  clearTimeout(entranceTimer);
  if (entranceDue && !waiting) {
    entranceDue = false;
    main.setAttribute('data-entering', '');
    entranceTimer = setTimeout(() => main.removeAttribute('data-entering'), 1600);
  } else {
    main.removeAttribute('data-entering');
  }
}

function focusHeading() {
  const title = main.querySelector('h1');
  if (!title) return;
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  window.scrollTo(0, 0);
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
  const section = { laporan: 'lacak', diterima: 'lapor' }[activePage] ?? activePage;
  for (const item of document.querySelectorAll('#main-nav a')) {
    item.toggleAttribute('data-current', item.hash === `#${section}`);
    if (item.hasAttribute('data-current')) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  }
  window.laporLabAnimations?.reset();
  prunePreviews();
  markEntrance(viewKeyFor(activePage), waitingView());
  main.innerHTML = views[activePage]();
  const title = main.querySelector('h1');
  document.title = title ? `LaporLab | ${title.textContent}` : 'LaporLab';
  if (focus) focusHeading();
  window.laporLabAnimations?.render(activePage, main);
}

function previewUrl(file) {
  if (!previews.has(file)) previews.set(file, URL.createObjectURL(file));
  return previews.get(file);
}

function prunePreviews() {
  const kept = new Set(draft.files);
  for (const [file, url] of previews) {
    if (kept.has(file)) continue;
    URL.revokeObjectURL(url);
    previews.delete(file);
  }
}

function formatDate(value, dateStyle = 'long') {
  if (!value) return '';
  return new Intl.DateTimeFormat('id-ID', { dateStyle, timeZone: 'UTC' }).format(new Date(value));
}

function formatMessageTime(value) {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

function shortDate(value) {
  return value ? new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(value)) : '';
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KiB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MiB`;
}

function categoryLabel(key) {
  return categories[categoryKeys.indexOf(key)] ?? key;
}

function badge(status) {
  return `<span class="badge" data-status="${escape(status)}">${escape(reportStatuses[status] ?? status)}</span>`;
}

// Ciri khas: tahap penanganan digambar sebagai jalur sirkuit dengan pad.
function traceStages(report) {
  const history = report.history ?? [];
  const reachedAt = status => history.find(event => event.status === status)?.changedAt;
  const lastStage = [...history].reverse().find(event => stages.includes(event.status))?.status ?? 'received';
  const waiting = report.status === 'needs_information';
  const closed = report.status === 'closed_without_action';
  const reached = Math.max(0, stages.indexOf(waiting || closed ? lastStage : report.status));
  return stages.map((stage, index) => {
    const label = reportStatuses[stage];
    if (closed && index === stages.length - 1) return { label: 'Ditutup', meta: shortDate(reachedAt('closed_without_action')), state: 'closed' };
    if (index < reached || (index === reached && (closed || report.status === 'resolved'))) return { label, meta: shortDate(reachedAt(stage)), state: 'done' };
    if (index === reached) return { label, meta: waiting ? 'Perlu informasi' : shortDate(reachedAt(stage)), state: waiting ? 'waiting' : 'current' };
    return { label, meta: '', state: closed ? 'skipped' : 'todo' };
  });
}

function traceMarkup(report) {
  const spoken = { done: 'selesai', current: 'tahap saat ini', waiting: 'menunggu informasi', closed: 'laporan ditutup', todo: 'belum dimulai', skipped: 'tidak dilalui' };
  return `<ol class="trace" aria-label="Tahap penanganan">${traceStages(report).map((item, index) => {
    const reached = ['done', 'current', 'waiting'].includes(item.state);
    const current = item.state === 'current' || item.state === 'waiting';
    return `<li class="${item.state}${reached ? ' reached' : ''}" style="--i:${index}"${current ? ' aria-current="step"' : ''}>
      <span class="pad" aria-hidden="true"></span>
      <span class="trace-text"><span class="trace-label">${escape(item.label)}<span class="sr-only">, ${spoken[item.state]}</span></span><span class="trace-meta">${escape(item.meta)}</span></span>
    </li>`;
  }).join('')}</ol>`;
}

function beranda() {
  const flow = [
    ['Tulis laporan', 'Pilih peran Anda, ceritakan kronologi, dan sebutkan pihak yang diduga terlibat. Identitas Anda boleh dikosongkan.'],
    ['Lampirkan bukti', 'Tambahkan satu sampai lima gambar, lalu jelaskan bagian yang berkaitan dengan kejadian.'],
    ['Simpan kode rahasia', 'Setelah terkirim, Anda menerima kode pelacakan. Simpan baik-baik karena kode yang hilang tidak dapat dipulihkan.'],
    ['Pantau dan jawab', 'Lihat status penanganan, jawab pertanyaan petugas, dan baca hasil akhirnya dengan kode yang sama.'],
  ];
  return `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-media">
      <img src="assets/img/hero-lab.webp" srcset="assets/img/hero-lab-960.webp 960w, assets/img/hero-lab.webp 1536w" sizes="100vw" width="1536" height="864" alt="" fetchpriority="high" decoding="async">
    </div>
    <div class="container hero-inner">
      <div class="hero-copy page-item">
        <h1 class="display" id="hero-title">Laporkan dugaan suap kehadiran dan nilai dalam praktikum</h1>
        <p class="lead">Untuk praktikan dan asisten Lab Teknik Komputer. Identitas pelapor boleh dikosongkan, lampirkan bukti gambar, lalu pantau penanganannya dengan kode rahasia.</p>
        <div class="actions">${link('Buat laporan', 'lapor', '', '', 'arrow-right')}${link('Lacak laporan', 'lacak', 'secondary')}</div>
      </div>
    </div>
    <div class="container hero-stage">${heroPreview()}</div>
  </section>

  <section class="section" aria-labelledby="flow-title">
    <div class="container">
      <div class="section-head reveal">
        <h2 class="section-title" id="flow-title">Cara kerja LaporLab</h2>
        <p class="lead">Empat langkah dari laporan sampai hasil penanganan, tanpa membuat akun</p>
      </div>
      <ol class="flow">${flow.map(([title, text], index) => `<li class="flow-step">
        <div class="flow-node"><span class="flow-pad" aria-hidden="true">${index + 1}</span>${index < flow.length - 1 ? '<span class="flow-line" aria-hidden="true"></span>' : ''}</div>
        <h3>${title}</h3><p>${text}</p>
      </li>`).join('')}</ol>
    </div>
  </section>

  <section class="section" aria-labelledby="category-title">
    <div class="container split">
      <div>
        <div class="section-head reveal">
          <h2 class="section-title" id="category-title">Apa yang dapat dilaporkan</h2>
          <p class="lead">Kejadian dalam pelaksanaan praktikum yang Anda alami, lihat, atau ketahui dari orang lain</p>
        </div>
        ${categoryList(true)}
      </div>
      <aside class="card prep-card reveal" aria-labelledby="prep-title">
        <div><span class="card-mark sm">${icon('clipboard-list')}</span><h3 class="card-title" id="prep-title">Siapkan sebelum melapor</h3></div>
        <ul class="checklist">
          <li>${icon('check')}<span>Tanggal, lokasi, dan sesi praktikum</span></li>
          <li>${icon('check')}<span>Nama atau kode pihak yang diduga terlibat, jika diketahui</span></li>
          <li>${icon('check')}<span>Kronologi: apa, siapa, kapan, di mana, dan bagaimana</span></li>
          <li>${icon('check')}<span>Minimal satu gambar bukti, misalnya tangkapan layar percakapan</span></li>
        </ul>
        <div class="notice accent">${icon('eye-off')}<span>Nama, kelas, dan kode asisten pelapor boleh dikosongkan bila Anda ingin melapor secara anonim.</span></div>
        ${link('Buat laporan', 'lapor', 'block', '', 'arrow-right')}
      </aside>
    </div>
  </section>

  <section class="section" aria-labelledby="saksi-title">
    <div class="container">
      <div class="card saksi reveal">
        <div class="saksi-copy">
          <p class="eyebrow-line">Program SAKSI</p>
          <h2 class="section-title" id="saksi-title">Langkah pertama dari lima komponen integritas praktikum</h2>
          <p>Program SAKSI diusulkan dalam artikel Kelompok 5, “Ketika Kehadiran dan Nilai Dapat Dibeli”, berdasarkan survei asisten di Laboratorium Teknik Komputer. LaporLab mengerjakan komponen kanal pelaporan beserta proses penanganannya.</p>
          <p class="small">Selaras dengan SDG 16.5, mengurangi korupsi dan suap dalam segala bentuknya · #CivicIntegrity</p>
        </div>
        <ol class="saksi-list" aria-label="Komponen Program SAKSI">
          <li><span class="pin" aria-hidden="true">S</span><span class="saksi-name">Silang-cek berkala</span></li>
          <li><span class="pin" aria-hidden="true">A</span><span class="saksi-name">Akses rekap transparan</span></li>
          <li class="current"><span class="pin" aria-hidden="true">K</span><span class="saksi-name">Kanal pelaporan</span><span class="saksi-tag">LaporLab</span></li>
          <li><span class="pin" aria-hidden="true">S</span><span class="saksi-name">Sanksi berjenjang</span></li>
          <li><span class="pin" aria-hidden="true">I</span><span class="saksi-name">Integritas melalui edukasi</span></li>
        </ol>
      </div>
    </div>
  </section>

  <section class="section track-section" aria-labelledby="track-title">
    <div class="container">
      <div class="card track-band reveal">
        <div>
          <h2 class="section-title" id="track-title">Sudah mengirim laporan?</h2>
          <p class="muted">Masukkan kode pelacakan untuk melihat status, menjawab pertanyaan petugas, atau menambah bukti</p>
        </div>
        <form class="track-form" id="tracking-form">
          <label class="sr-only" for="tracking-code">Kode pelacakan</label>
          <div class="track-input">
            <input type="text" id="tracking-code" name="tracking-code" class="mono" required maxlength="50" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Tempel kode pelacakan" aria-describedby="tracking-error">
            <button class="button">Lacak${icon('arrow-right')}</button>
          </div>
          <p class="error" id="tracking-error" role="alert" hidden></p>
          <p class="loading small" role="status" id="tracking-progress" hidden><span class="spinner"></span>Sedang mencari laporan</p>
        </form>
      </div>
    </div>
  </section>`;
}

function heroPreview() {
  const message = trackingSample.messages[0];
  return `<div class="hero-preview page-item" aria-hidden="true" inert>
    <div class="preview-bar"><strong>Perkembangan laporan</strong><span class="preview-tag">Contoh tampilan</span></div>
    <div class="preview-body">
      <div class="preview-meta">
        <div><span class="preview-label">Kode pelacakan</span><span class="preview-code mono">A3F9 •••• 7C21</span></div>
        ${badge(trackingSample.status)}
      </div>
      ${traceMarkup(trackingSample)}
      <div class="message"><div class="message-meta"><strong>Petugas</strong><span>${escape(formatMessageTime(message.createdAt))}</span></div><p>${escape(message.text)}</p></div>
      <div class="preview-reply"><span>Tulis jawaban</span><span class="button small">${icon('send')}Kirim jawaban</span></div>
    </div>
  </div>`;
}

function categoryList(reveal = false) {
  return `<ul class="category-list">${categories.map((name, index) => `<li${reveal ? ' class="reveal"' : ''}>
    <span class="pad" aria-hidden="true"></span><div><h3>${name}</h3><p>${categoryNotes[index]}</p></div>
  </li>`).join('')}</ul>`;
}

function roleList() {
  return `<ul class="role-list">${Object.entries(roles).map(([key, label]) =>
    `<li><span class="pad" aria-hidden="true"></span><div><strong>${label}</strong><span>${roleNotes[key]}</span></div></li>`).join('')}</ul>`;
}

function panduan() {
  return `<div class="container page">
    <div class="page-head page-item">
      <p class="eyebrow-line">Panduan pelaporan</p>
      <h1 class="title">Cara menulis laporan yang dapat diperiksa</h1>
      <p class="lead">Laporan yang jelas membantu petugas memeriksa kejadian tanpa harus banyak bertanya kembali</p>
    </div>
    <div class="layout-2 page-item">
      <article class="doc">
        <section aria-labelledby="guide-category"><h2 id="guide-category">Kejadian yang dapat dilaporkan</h2>${categoryList()}</section>
        <section aria-labelledby="guide-story"><h2 id="guide-story">Menulis kronologi</h2>
          <p>Jelaskan apa yang terjadi, siapa yang terlibat, kapan dan di mana kejadian berlangsung, bagaimana prosesnya, serta dari mana Anda mengetahui kejadian tersebut.</p>
          <p>Bedakan hal yang Anda lihat atau alami langsung dengan informasi dari orang lain.</p>
          <div class="notice">${icon('info')}<span>Contoh: “Pada sesi praktikum pagi, 1 Desember, asisten berkode AST-02 meminta imbalan agar kehadiran saya tetap dicatat. Saya mengalaminya sendiri.”</span></div>
        </section>
        <section aria-labelledby="guide-party"><h2 id="guide-party">Pihak yang dilaporkan</h2>
          <p>Satu laporan dapat menyebut beberapa pihak. Untuk asisten, tulis nama atau kode asisten. Untuk praktikan, tulis nama, NIM, kelas, atau keterangan pengenal lain yang Anda ketahui. Tulis satu orang untuk setiap pihak.</p>
          <p>Jika identitas lengkap tidak diketahui, centang “Identitas tidak diketahui atau tidak ada dalam daftar”, lalu tulis ciri yang membantu petugas mengenali pihak tersebut.</p>
        </section>
        <section aria-labelledby="guide-evidence"><h2 id="guide-evidence">Bukti gambar</h2>
          <p>Lampirkan minimal satu gambar yang jelas, misalnya tangkapan layar percakapan atau foto lembar presensi, lalu jelaskan bagian yang mendukung laporan. Hindari informasi pribadi yang tidak berkaitan dengan kejadian.</p>
          <div class="notice">${icon('image')}<span>Foto dari kamera ponsel dapat menyimpan data lokasi dan waktu di dalam berkasnya. Kirim tangkapan layar dari foto tersebut bila ingin mengurangi jejak.</span></div>
        </section>
        <section aria-labelledby="guide-status"><h2 id="guide-status">Arti status laporan</h2>
          <dl class="status-list">${Object.keys(reportStatuses).map(key => `<div><dt>${badge(key)}</dt><dd>${statusNotes[key]}</dd></div>`).join('')}</dl>
          <p>Setelah Anda menjawab permintaan informasi, laporan kembali ke tahap pemeriksaan atau penanganan sebelumnya. Status Selesai tidak otomatis berarti pihak terlapor terbukti bersalah.</p>
        </section>
      </article>
      <aside class="side-stack sticky">
        <section class="card guide-card" aria-labelledby="guide-code">
          <span class="card-mark sm">${icon('key-round')}</span>
          <h2 class="card-title" id="guide-code">Simpan kode rahasia</h2>
          <p class="card-text">Kode pelacakan tampil satu kali setelah laporan terkirim. Salin atau unduh sebelum menutup halaman. Untuk laporan anonim, kode yang hilang tidak dapat dipulihkan.</p>
          <div class="actions">${link('Buat laporan', 'lapor', 'block', '', 'arrow-right')}${link('Lacak laporan', 'lacak', 'secondary block')}</div>
        </section>
        <section class="card guide-card" aria-labelledby="guide-roles">
          <h2 class="card-title" id="guide-roles">Siapa yang menangani</h2>
          ${roleList()}
        </section>
      </aside>
    </div>
  </div>`;
}

function reportForm() {
  if (sendingReport) {
    return `<div class="container tight page"><section class="card auth-card page-item">
      <div class="loading"><span class="spinner"></span><div><h1 class="card-title">Mengirim laporan</h1><p class="muted small" role="status">Bukti sedang dikirim. Tunggu sampai kode pelacakan muncul.</p></div></div>
    </section></div>`;
  }
  const titles = ['Tentang pelapor', 'Ceritakan kejadian', 'Lampirkan bukti', 'Periksa laporan'];
  const leads = [
    'Semua kolom wajib diisi kecuali yang bertanda Opsional',
    'Sebutkan pihak yang diduga terlibat, waktu, tempat, dan kronologinya',
    'Tambahkan gambar bukti dan jelaskan kaitannya dengan kejadian',
    'Pastikan isi laporan sudah benar sebelum mengirim',
  ];
  const fields = [reporterFields, incidentFields, evidenceFields, reviewFields];
  return `<div class="container page">
    <div class="form-head page-item">
      <p class="eyebrow-line">Buat laporan · Langkah ${step + 1} dari ${steps.length}</p>
      <h1 class="title">${titles[step]}</h1>
      <p class="lead">${leads[step]}</p>
    </div>
    <ol class="stepper page-item" aria-label="Langkah formulir">${steps.map((label, index) => {
      const state = index === step ? ' aria-current="step"' : index < step ? ' class="done"' : '';
      return `<li${state}><span class="pad" aria-hidden="true">${index < step ? icon('check', 'sm') : index + 1}</span><span class="step-name">${label}</span>${index < step ? '<span class="sr-only">, selesai</span>' : ''}</li>`;
    }).join('')}</ol>
    <div class="layout-2 page-item">
      <form class="card form" id="report-form">${fields[step]()}
        <div id="report-error" role="alert" class="error" ${submitError ? '' : 'hidden'}>${escape(submitError)}</div>
        <div class="form-actions">${step ? action('Kembali', 'previous', 'ghost', 'arrow-left') : link('Kembali', 'beranda', 'ghost', 'arrow-left')}
          <button class="button" type="submit">${['Lanjut ke kejadian', 'Lanjut ke bukti', 'Tinjau laporan', 'Kirim laporan'][step]}${icon(step === 3 ? 'send' : 'arrow-right')}</button>
        </div>
      </form>
      <aside class="side-stack sticky">${formTips()}</aside>
    </div>
  </div>`;
}

function formTips() {
  const tip = [
    ['eye-off', 'Melapor tanpa identitas', 'Kosongkan nama, kelas, dan kode asisten jika ingin melapor secara anonim. Kode pelacakan tetap Anda terima.'],
    ['file-text', 'Menulis kronologi', 'Jelaskan apa, siapa, kapan, di mana, dan bagaimana kejadian berlangsung. Pisahkan pengalaman langsung dari informasi orang lain.'],
    ['image', 'Bukti yang membantu', 'Tangkapan layar percakapan, foto lembar presensi, atau rekap nilai. Foto dari kamera ponsel dapat menyimpan data lokasi, jadi tangkapan layar lebih aman.'],
    ['circle-check', 'Sebelum mengirim', 'Isi laporan tidak dapat diubah setelah terkirim. Anda tetap dapat menjawab pertanyaan petugas dan menambah bukti dengan kode pelacakan.'],
  ][step];
  return `<section class="card" aria-labelledby="tip-title"><span class="card-mark sm">${icon(tip[0])}</span><h2 class="card-title" id="tip-title">${tip[1]}</h2><p class="card-text">${tip[2]}</p></section>
    <p class="aside-note">${icon('info')}<span>Petugas memeriksa isi laporan sebelum mengambil tindakan. Kelengkapan laporan tidak otomatis membuktikan dugaan.</span></p>`;
}

function reporterFields() {
  const types = [['Praktikan', 'Mengikuti praktikum sebagai mahasiswa'], ['Asisten Laboratorium', 'Membantu pelaksanaan praktikum di laboratorium']];
  return `<fieldset class="form-section"><legend>Anda melapor sebagai</legend><div class="choice-grid">
      ${types.map(([type, note]) => `<label class="choice"><input type="radio" name="type" value="${type}" required ${draft.type === type ? 'checked' : ''}><strong>${type}</strong><span>${note}</span></label>`).join('')}
    </div></fieldset>
    <div class="form-section">
      <div class="section-label"><h2 class="card-title">Identitas pelapor</h2><p class="field-hint">Identitas tidak wajib diisi. Kosongkan jika ingin melapor secara anonim.</p></div>
      <div class="two">${field('name', 'Nama pelapor', draft.name, { optional: true, autocomplete: 'off' })}
      ${draft.type ? field('reporterCode', draft.type === 'Praktikan' ? 'Kelas' : 'Kode asisten pelapor', draft.reporterCode, { optional: true, autocomplete: 'off' }) : ''}</div>
    </div>`;
}

function incidentFields() {
  return `<div class="form-section">
      <div class="section-label"><h2 class="card-title">Pihak yang dilaporkan</h2><p class="field-hint">Tulis satu nama atau kode untuk setiap pihak, misalnya AST-03</p></div>
      ${draft.parties.map((person, index) => partyFields(person, index)).join('')}
      <div>${draft.parties.length < 5 ? action('Tambah pihak terlapor', 'add-party', 'secondary small', 'plus') : '<p class="field-hint">Demo mendukung hingga lima pihak terlapor</p>'}</div>
    </div>
    <div class="form-section">
      <div class="section-label"><h2 class="card-title">Detail kejadian</h2></div>
      <div class="two">${field('date', 'Tanggal kejadian', draft.date, { type: 'date', required: true })}
      ${select('category', 'Kategori', categories, draft.category)}</div>
      <label class="check"><input type="checkbox" name="approximate" ${draft.approximate ? 'checked' : ''}> Tanggal merupakan perkiraan</label>
      ${field('location', 'Lokasi atau konteks praktikum', draft.location, { required: true, placeholder: 'Contoh: ruang praktikum, sesi pagi modul 3' })}
      ${field('story', 'Kronologi', draft.story, {
        type: 'textarea', required: true, max: 3000, counter: true,
        help: 'Jelaskan apa, siapa, kapan, di mana, bagaimana, dan dari mana Anda mengetahui kejadian'
      })}
    </div>`;
}

function partyFields(person, index) {
  const suffix = index + 1;
  return `<fieldset class="party"><legend>Pihak ${suffix}</legend>
    ${draft.parties.length > 1 ? `<button type="button" class="button ghost small icon-only party-remove" data-action="delete-party-${index}" aria-label="Hapus pihak ${suffix}">${icon('trash-2')}</button>` : ''}
    <div class="two">${select(`kind-${index}`, 'Jenis pihak', parties, person.kind)}
    ${field(`identity-${index}`, person.unknown ? 'Keterangan pengenal' : 'Nama atau kode pihak terlapor', person.identity, {
      required: true, placeholder: person.unknown ? 'Contoh: asisten sesi Rabu pagi' : 'Contoh: AST-03'
    })}</div>
    <label class="check"><input type="checkbox" name="unknown-${index}" ${person.unknown ? 'checked' : ''}> Identitas tidak diketahui atau tidak ada dalam daftar</label>
  </fieldset>`;
}

function evidenceFields() {
  const count = draft.files.length;
  return `<div class="form-section">
      <div class="field">
        <div class="field-label"><label for="evidence">Gambar bukti</label><span class="field-tag">${count} dari 5</span></div>
        <div class="dropzone">
          <input type="file" id="evidence" accept="image/jpeg,image/png,image/webp" multiple aria-required="true" aria-describedby="evidence-hint report-error"${count >= 5 ? ' disabled' : ''}>
          <span class="dropzone-icon">${icon('image-plus')}</span>
          <strong>${count >= 5 ? 'Batas lima gambar tercapai' : count ? 'Tambah gambar lain' : 'Pilih atau seret gambar bukti'}</strong>
          <p id="evidence-hint">JPG, PNG, atau WebP. Satu sampai lima gambar, maksimal 5 MiB per gambar</p>
        </div>
      </div>
      ${count ? `<ul class="thumbs" aria-label="Lampiran dipilih">${draft.files.map((file, index) => `<li class="thumb">
        <img src="${previewUrl(file)}" alt="Pratinjau ${escape(file.name)}">
        <div class="thumb-foot"><span class="thumb-name"><span>${escape(file.name)}</span><small>${formatSize(file.size)}</small></span>
          <button type="button" class="button ghost small icon-only" data-action="delete-file-${index}" aria-label="Hapus lampiran ${index + 1}, ${escape(file.name)}">${icon('trash-2')}</button>
        </div>
      </li>`).join('')}</ul>` : ''}
    </div>
    <div class="form-section">
      ${field('explanation', 'Informasi pendukung', draft.explanation, {
        type: 'textarea', required: true, max: 1800, counter: true,
        help: 'Jelaskan apa yang terlihat pada gambar dan kaitannya dengan kejadian'
      })}
    </div>`;
}

function reviewFields() {
  const identity = [draft.name, draft.reporterCode].filter(Boolean).join(' · ') || 'Tidak dicantumkan';
  const groups = [
    ['Pelapor', 'edit-0', [['Jenis pelapor', draft.type], ['Identitas pelapor', identity]]],
    ['Kejadian', 'edit-1', [
      ['Pihak yang dilaporkan', draft.parties.map(person => `${person.kind}: ${person.identity}${person.unknown ? ' (identitas belum diketahui)' : ''}`).join('\n')],
      ['Tanggal', `${formatDate(draft.date)}${draft.approximate ? ' (perkiraan)' : ''}`],
      ['Lokasi atau konteks', draft.location], ['Kategori', draft.category], ['Kronologi', draft.story],
    ]],
    ['Bukti', 'edit-2', [
      ['Lampiran', `${draft.files.length} gambar`, draft.files.length ? `<span class="thumb-strip">${draft.files.map(file => `<img src="${previewUrl(file)}" alt="${escape(file.name)}">`).join('')}</span>` : ''],
      ['Informasi pendukung', draft.explanation],
    ]],
  ];
  return `<div class="review">${groups.map(([title, name, rows]) => `<section class="review-group" aria-labelledby="${name}-title">
      <div class="review-head"><h2 class="card-title" id="${name}-title">${title}</h2>${action('Ubah', name, 'ghost small', 'pencil', ` aria-label="Ubah ${title.toLowerCase()}"`)}</div>
      <dl class="facts">${rows.map(([label, value, extra = '']) => `<div><dt>${label}</dt><dd>${escape(value)}${extra}</dd></div>`).join('')}</dl>
    </section>`).join('')}</div>
    <label class="check confirm"><input type="checkbox" name="confirmed" required ${draft.confirmed ? 'checked' : ''}> Saya menyampaikan laporan dengan jujur berdasarkan informasi yang saya ketahui.</label>`;
}

function diterima() {
  if (!submitted) return unavailable('Belum ada laporan yang dikirim di tab ini', 'lapor', 'Buat laporan', 'Kirim laporan terlebih dahulu untuk menerima kode pelacakan.');
  const groups = submitted.code.match(/.{1,4}/g) ?? [submitted.code];
  return `<div class="container narrow page">
    <section class="receipt page-item" aria-labelledby="receipt-title">
      <div class="receipt-top">
        <span class="receipt-mark">${icon('check')}</span>
        <h1 class="title" id="receipt-title">Laporan diterima</h1>
        <p class="muted">Simpan kode ini untuk melihat perkembangan laporan, menjawab pertanyaan petugas, dan menambah bukti. Kode tidak dapat ditampilkan lagi setelah halaman ditutup.</p>
      </div>
      <div class="receipt-tear" aria-hidden="true"></div>
      <div class="receipt-code">
        <span class="mini-title">Kode pelacakan</span>
        <code class="code-groups" id="report-code">${groups.map(group => `<span class="code-group">${escape(group)}</span>`).join('')}</code>
        <div class="actions">${action('Salin kode', 'copy', 'secondary', 'copy')}${action('Unduh kode', 'download', 'secondary', 'download')}<p id="copy-status" class="copy-status" role="status"></p></div>
        <div class="notice warning">${icon('triangle-alert')}<span>Jangan bagikan kode. Siapa pun yang memilikinya dapat melihat status dan mengunduh bukti.</span></div>
      </div>
    </section>
    <form id="tracking-form" class="receipt-next page-item">
      <p class="error" id="tracking-error" role="alert" hidden></p>
      <p class="loading" role="status" id="tracking-progress" hidden><span class="spinner"></span>Sedang mencari laporan</p>
      <div class="actions"><button class="button">Lihat perkembangan${icon('arrow-right')}</button>${link('Kembali ke beranda', 'beranda', 'ghost')}</div>
    </form>
  </div>`;
}

function lacak() {
  return `<div class="container tight page">
    <section class="card auth-card page-item" aria-labelledby="track-page-title">
      <span class="card-mark">${icon('search')}</span>
      <h1 class="title" id="track-page-title">Lacak laporan</h1>
      <p class="muted">Masukkan kode pelacakan yang Anda simpan setelah mengirim laporan</p>
      <form id="tracking-form" class="form">
        <div class="field">
          <div class="field-label"><label for="tracking-code">Kode pelacakan</label></div>
          <p class="field-hint" id="tracking-code-hint">32 karakter berupa angka dan huruf A sampai F. Spasi dan tanda hubung boleh ikut ditempel.</p>
          <input type="text" id="tracking-code" name="tracking-code" class="mono" required maxlength="50" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-describedby="tracking-code-hint tracking-error">
        </div>
        <p class="error" id="tracking-error" role="alert" hidden></p>
        <p class="loading" role="status" id="tracking-progress" hidden><span class="spinner"></span>Sedang mencari laporan</p>
        <div class="actions"><button class="button">${icon('search')}Lacak laporan</button>${action('Gunakan kode contoh', 'example-code', 'ghost')}</div>
      </form>
    </section>
    <p class="aside-note page-item">${icon('key-round')}<span>Kode bersifat rahasia. Siapa pun yang memegangnya dapat melihat status dan mengunduh bukti. Kode contoh membuka skenario simulasi.</span></p>
  </div>`;
}

function threadMarkup(messages, viewer) {
  if (!messages.length) return `<p class="empty-line">${viewer === 'reporter' ? 'Belum ada pesan dari petugas' : 'Belum ada percakapan dengan pelapor'}</p>`;
  return `<div class="thread">${messages.map(message => {
    const fromReporter = message.author === 'reporter';
    const own = fromReporter === (viewer === 'reporter');
    const author = fromReporter ? (viewer === 'reporter' ? 'Anda' : 'Pelapor') : 'Petugas';
    return `<div class="message${own ? ' own' : ''}"><div class="message-meta"><strong>${author}</strong>${message.createdAt ? `<span>${escape(formatMessageTime(message.createdAt))}</span>` : ''}</div><p>${escape(message.text)}</p></div>`;
  }).join('')}</div>`;
}

function notesMarkup(notes) {
  if (!notes.length) return '<p class="empty-line">Belum ada catatan internal</p>';
  return `<div class="thread">${notes.map(note => `<div class="message note"><div class="message-meta"><strong>${escape(note.author)}</strong>${note.createdAt ? `<span>${escape(formatMessageTime(note.createdAt))}</span>` : ''}</div><p>${escape(note.text)}</p></div>`).join('')}</div>`;
}

function statusTimeline(history) {
  return `<ol class="timeline">${history.map(event => `<li><span class="pad" aria-hidden="true"></span><div>
    <strong>${escape(reportStatuses[event.status] ?? event.status)}</strong>${event.changedAt ? `<span class="meta">${escape(formatMessageTime(event.changedAt))}</span>` : ''}
  </div></li>`).join('')}</ol>`;
}

function clarificationForm() {
  return `<form id="stored-reply-form" class="form">
    ${field('reply', 'Jawaban klarifikasi', '', { type: 'textarea', required: true, max: 1600, counter: true })}
    <div class="field">
      <div class="field-label"><span class="label-text" id="reply-images-label">Gambar tambahan</span><span class="field-tag">Opsional</span></div>
      <p class="field-hint" id="reply-images-hint">Maksimal lima gambar JPG, PNG, atau WebP, masing-masing maksimal 5 MiB</p>
      <div class="file-pick">
        <input id="reply-images" name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-labelledby="reply-images-label" aria-describedby="reply-images-hint reply-images-status reply-error">
        <label for="reply-images" class="button secondary small" aria-hidden="true">${icon('image-plus')}Pilih gambar</label>
        <span class="file-pick-status" id="reply-images-status">Belum ada gambar dipilih</span>
      </div>
    </div>
    <p class="error" id="reply-error" role="alert" hidden></p>
    <p class="loading" id="reply-progress" role="status" hidden><span class="spinner"></span>Sedang mengirim jawaban</p>
    <div><button class="button" type="submit">${icon('send')}Kirim jawaban</button></div>
  </form>`;
}

function unavailable(message, page, label, text = '') {
  return `<div class="container tight page"><section class="card auth-card empty page-item">
    <span class="card-mark">${icon('inbox')}</span><h1 class="card-title">${escape(message)}</h1>${text ? `<p class="muted">${escape(text)}</p>` : ''}${link(label, page)}
  </section></div>`;
}

function trackDetail() {
  if (!tracked) return unavailable('Masukkan kode untuk membuka laporan', 'lacak', 'Lacak laporan', 'Perkembangan laporan tampil setelah kode pelacakan diperiksa.');
  const demo = !trackedCode;
  const pending = Boolean(tracked.pendingRequestId);
  const closed = tracked.status === 'closed_without_action';
  return `<div class="container page">
    <div class="back-nav page-item">${link('Kembali ke pelacakan', 'lacak', 'ghost small', 'arrow-left')}</div>
    <div class="detail-head page-item">
      <div>
        <p class="eyebrow-line${demo ? '' : ' mono'}">${demo ? 'Data simulasi dari kode contoh' : `Kode •••• ${escape(trackedCode.slice(-4))}`}</p>
        <h1 class="title">Perkembangan laporan</h1>
        <p class="muted">${escape(categoryLabel(tracked.category))} · kejadian ${escape(formatDate(tracked.date))}${tracked.approximate ? ' (perkiraan)' : ''}</p>
      </div>
      ${badge(tracked.status)}
    </div>
    <section class="card trace-card page-item" aria-label="Tahap penanganan">${traceMarkup(tracked)}</section>
    <div class="layout-2 page-item">
      <div class="stack-lg">
        <section class="card" aria-labelledby="thread-title">
          <div class="card-head"><h2 class="card-title" id="thread-title">Percakapan dengan petugas</h2>${pending || demo ? '' : action('Perbarui status', 'refresh-tracking', 'ghost small', 'refresh-cw')}</div>
          ${threadMarkup(tracked.messages, 'reporter')}
          ${pending ? `<div class="request"><div class="request-head">${icon('message-square')}<span>Petugas menunggu jawaban Anda</span></div>
            ${demo ? `<form id="reply-form" class="form">${field('reply', 'Keterangan tambahan', '', { type: 'textarea', required: true, max: 1600, counter: true })}<div><button class="button">${icon('send')}Kirim jawaban</button></div></form>` : clarificationForm()}
          </div>` : demo ? '' : '<p class="error" id="refresh-error" role="alert" hidden></p>'}
        </section>
        <section class="card" aria-labelledby="outcome-title">
          <h2 class="card-title" id="outcome-title">${closed ? 'Alasan penutupan' : 'Hasil penanganan'}</h2>
          ${tracked.outcome ? `<p class="prose">${escape(tracked.outcome)}</p>` : '<p class="empty-line">Hasil penanganan tampil di sini setelah laporan selesai atau ditutup</p>'}
          ${tracked.status === 'resolved' ? `<p class="aside-note outcome-note">${icon('info')}<span>Status Selesai tidak otomatis berarti pihak terlapor terbukti bersalah.</span></p>` : ''}
        </section>
      </div>
      <aside class="side-stack">
        <section class="card" aria-labelledby="files-title">
          <h2 class="card-title" id="files-title">Gambar bukti</h2>
          ${tracked.attachments.length ? `<ul class="files">${tracked.attachments.map((file, index) => `<li class="file">
            <span class="file-icon">${icon('image')}</span>
            <span class="file-text"><span class="file-name">${escape(file.filename)}</span><span class="file-meta">${file.messageId ? 'Bukti tambahan' : 'Lampiran laporan'}</span></span>
            ${demo ? '' : `<button type="button" class="button ghost small icon-only" data-action="download-evidence-${index}" aria-label="Unduh gambar ${index + 1}, ${escape(file.filename)}">${icon('download')}</button>`}
          </li>`).join('')}</ul>` : '<p class="empty-line">Belum ada gambar bukti</p>'}
          <p class="error" id="attachment-error" role="alert" hidden></p>
        </section>
        <section class="card" aria-labelledby="history-title">
          <h2 class="card-title" id="history-title">Riwayat status</h2>
          ${statusTimeline(tracked.history)}
        </section>
      </aside>
    </div>
  </div>`;
}

function staffEntry() {
  if (checkingStaffSession) return '<div class="container tight page"><h1 class="sr-only">Portal petugas</h1><p class="loading" role="status"><span class="spinner"></span>Memeriksa sesi petugas</p></div>';
  return `<div class="container page">
    <div class="auth">
      <div class="auth-media page-item">
        <img src="assets/img/hero-lab.webp" width="1536" height="864" alt="" decoding="async">
        <section class="card auth-roles" aria-labelledby="roles-title">
          <h2 class="mini-title" id="roles-title">Pengguna portal petugas</h2>
          ${roleList()}
        </section>
      </div>
      <div class="auth-form page-item">
        <div class="back-nav">${link('Kembali ke beranda', 'beranda', 'ghost small', 'arrow-left')}</div>
        <h1 class="title">Masuk ke portal petugas</h1>
        <p class="muted">Gunakan akun petugas laboratorium Anda. Setiap tindakan dicatat atas nama akun yang masuk.</p>
        <form id="staff-form" class="form">
          ${field('username', 'Username', '', { required: true, max: 40, autocomplete: 'username' })}
          ${field('password', 'Password', '', { type: 'password', required: true, max: 100, autocomplete: 'current-password' })}
          <p class="error" id="staff-error" role="alert" ${staffMessage ? '' : 'hidden'}>${escape(staffMessage)}</p>
          <p class="loading" id="staff-progress" role="status" hidden><span class="spinner"></span>Sedang masuk</p>
          <button class="button block">Masuk</button>
        </form>
        <p class="aside-note">${icon('info')}<span>Pelapor tidak memerlukan akun. Laporan dipantau dengan kode pelacakan.</span></p>
      </div>
    </div>
  </div>`;
}

function portal() {
  if (!staffRole || checkingStaffSession) return staffEntry();
  return `<div class="portal">
    <aside class="portal-sidebar" aria-label="Navigasi petugas">
      <a href="#beranda" class="brand">${brand()}<span>LaporLab</span></a>
      <nav class="side-nav" aria-label="Menu petugas">
        <a href="#portal" data-action="queue" ${selected ? '' : 'aria-current="page"'}>${icon('inbox')}<span>${staffRole === 'pembina' ? 'Laporan eskalasi' : 'Antrean laporan'}</span></a>
      </nav>
      <div class="sidebar-foot">
        <div class="account"><span class="avatar" aria-hidden="true">${escape((staffUsername || '?').slice(0, 1).toUpperCase())}</span><div><strong>${escape(staffUsername)}</strong><span>${roles[staffRole]}</span></div></div>
        <a href="#petugas" class="side-link" data-action="leave">${icon('log-out')}<span>Keluar</span></a>
      </div>
    </aside>
    <div class="portal-main"><div class="portal-content">
      ${staffMessage ? `<p class="error page-item" role="alert">${escape(staffMessage)}</p>` : ''}
      ${selected ? staffDetail ? caseDetail(staffDetail) : detailPlaceholder() : queue()}
    </div></div>
  </div>`;
}

function detailPlaceholder() {
  return `<div class="back-nav">${action('Kembali ke antrean', 'queue', 'ghost small', 'arrow-left')}</div>
    ${staffLoading ? '<h1 class="sr-only">Detail laporan</h1><p class="loading" role="status"><span class="spinner"></span>Memuat laporan</p>'
      : `<div class="card queue-empty"><h1 class="card-title">Detail laporan belum dapat dimuat</h1>${action('Coba lagi', 'reload-staff', 'secondary small', 'refresh-cw')}</div>`}`;
}

function queue() {
  const descriptions = {
    admin: 'Periksa kelengkapan laporan dan tentukan jalur penanganannya',
    inti: 'Buka kasus yang diteruskan dan catat tindakan berikutnya',
    pembina: 'Tangani kasus yang dialihkan karena konflik kepentingan',
  };
  return `<div class="portal-head page-item">
      <p class="eyebrow-line">Laboratorium Demo · ${roles[staffRole]}</p>
      <h1 class="title">${staffRole === 'pembina' ? 'Laporan eskalasi' : 'Antrean laporan'}</h1>
      <p class="muted">${descriptions[staffRole]}</p>
    </div>
    <div class="tabs page-item" role="group" aria-label="Saring berdasarkan status">
      ${Object.entries(filterLabels).map(([key, label]) => `<button type="button" class="tab" data-action="filter-${key || 'all'}" aria-pressed="${key === caseFilter}">${label}</button>`).join('')}
    </div>
    <section class="card queue-card page-item" aria-label="Laporan yang dapat diakses">
      <div class="queue-head" aria-hidden="true"><span>Laporan</span><span>Tanggal kejadian</span><span>Diterima</span><span>Status</span><span>Penanggung jawab</span><span></span></div>
      <div id="queue-results" aria-live="polite">${queueResults()}</div>
    </section>`;
}

function queueResults() {
  if (staffLoading) return '<div class="queue-empty"><p class="loading" role="status"><span class="spinner"></span>Memuat antrean</p></div>';
  if (!staffQueue) return `<div class="queue-empty"><p>Antrean belum dapat dimuat</p>${action('Coba lagi', 'reload-staff', 'secondary small', 'refresh-cw')}</div>`;
  const { reports, page, hasNext } = staffQueue;
  const pagination = page > 1 || hasNext ? `<div class="pager"><span>Halaman ${page}</span><div class="actions" aria-label="Halaman antrean">
    ${page > 1 ? action('Sebelumnya', 'queue-prev', 'secondary small', 'arrow-left', ' aria-label="Halaman sebelumnya"') : ''}
    ${hasNext ? `<button type="button" class="button secondary small" data-action="queue-next" aria-label="Halaman berikutnya">Berikutnya${icon('arrow-right')}</button>` : ''}</div></div>` : '';
  if (!reports.length && page > 1) return `<div class="queue-empty"><p>Halaman ini kosong</p></div>${pagination}`;
  if (!reports.length) return `<div class="queue-empty"><span class="card-mark">${icon('inbox')}</span><p>${caseFilter ? 'Tidak ada laporan dengan status ini' : 'Belum ada laporan dalam antrean ini'}</p></div>`;
  return `<ul class="queue">${reports.map(report => {
    const category = categoryLabel(report.category);
    const shortId = report.id.slice(0, 8);
    return `<li class="queue-row">
      <div class="cell-main"><strong>${escape(category)}</strong><span class="case-id mono">#${escape(shortId)}</span></div>
      <div class="cell cell-date">${escape(formatDate(report.date, 'medium'))}</div>
      <div class="cell cell-in">${report.createdAt ? escape(formatMessageTime(report.createdAt)) : ''}</div>
      <div class="cell-status">${badge(report.status)}</div>
      <div class="cell cell-who">${report.assignee ? `<span class="avatar" aria-hidden="true">${escape(report.assignee.slice(0, 1).toUpperCase())}</span><span>${escape(report.assignee)}</span>` : '<span>Belum ditugaskan</span>'}</div>
      <div class="cell-open"><button type="button" class="row-open" data-action="open-${escape(report.id)}" aria-label="Buka laporan ${escape(shortId)}, ${escape(category)}">${icon('chevron-right')}</button></div>
    </li>`;
  }).join('')}</ul>${pagination}`;
}

function caseDetail(report) {
  const reporterType = report.reporterKind === 'assistant' ? 'Asisten Laboratorium' : 'Praktikan';
  const identity = [report.reporterName, report.reporterClass || report.reporterAssistantCode].filter(Boolean).join(' · ') || 'Tidak dicantumkan';
  const closed = report.status === 'closed_without_action';
  return `<div class="back-nav page-item">${action('Kembali ke antrean', 'queue', 'ghost small', 'arrow-left')}</div>
    <div class="detail-head page-item">
      <div>
        <p class="eyebrow-line mono">Laporan #${escape(report.id.slice(0, 8))}</p>
        <h1 class="title">${escape(categoryLabel(report.category))}</h1>
        <p class="muted">Kejadian ${escape(formatDate(report.date))}${report.approximate ? ' (perkiraan)' : ''} · ${escape(report.location)}</p>
      </div>
      ${badge(report.status)}
    </div>
    <section class="card trace-card page-item" aria-label="Tahap penanganan">${traceMarkup(report)}</section>
    <div class="case-grid page-item">
      <div class="stack-lg">
        <section class="card" aria-labelledby="case-content">
          <h2 class="card-title" id="case-content">Isi laporan</h2>
          <dl class="facts">
            <div><dt>Jenis pelapor</dt><dd>${reporterType}</dd></div>
            <div><dt>Identitas pelapor</dt><dd>${escape(identity)}</dd></div>
            <div><dt>Kronologi</dt><dd>${escape(report.story)}</dd></div>
            <div><dt>Informasi pendukung</dt><dd>${escape(report.explanation)}</dd></div>
          </dl>
        </section>
        <section class="card" aria-labelledby="case-parties">
          <h2 class="card-title" id="case-parties">Pihak yang dilaporkan</h2>
          <ul class="party-list">${report.parties.map(party => `<li><span class="party-kind">${party.kind === 'assistant' ? 'Asisten' : 'Praktikan'}</span><strong>${escape(party.identification)}</strong>${party.unknown ? '<span class="party-flag">Identitas belum diketahui</span>' : ''}</li>`).join('')}</ul>
        </section>
        <section class="card" aria-labelledby="case-files">
          <h2 class="card-title" id="case-files">Gambar bukti</h2>
          <ul class="files">${report.files.map((file, index) => `<li class="file">
            <span class="file-icon">${icon('image')}</span>
            <span class="file-text"><span class="file-name">${escape(file.filename)}</span><span class="file-meta">${file.messageId ? 'Bukti tambahan dari pelapor' : 'Lampiran laporan'}</span></span>
            <button type="button" class="button ghost small icon-only" data-action="staff-file-${index}" aria-label="Unduh gambar ${index + 1}, ${escape(file.filename)}">${icon('download')}</button>
          </li>`).join('')}</ul>
        </section>
        <section class="card" aria-labelledby="case-thread">
          <div class="card-head"><h2 class="card-title" id="case-thread">Percakapan dengan pelapor</h2>${report.pendingRequestId ? '<span class="badge" data-status="needs_information">Menunggu jawaban</span>' : ''}</div>
          ${threadMarkup(report.messages, 'staff')}
        </section>
        <section class="card" aria-labelledby="case-notes">
          <h2 class="card-title" id="case-notes">Catatan internal</h2>
          <p class="card-sub">Hanya dapat dibaca petugas yang berwenang menangani laporan ini</p>
          ${notesMarkup(report.notes)}
        </section>
        ${report.outcome ? `<section class="card" aria-labelledby="case-outcome"><h2 class="card-title" id="case-outcome">${closed ? 'Alasan penutupan' : 'Hasil penanganan'}</h2><p class="prose">${escape(report.outcome)}</p></section>` : ''}
        <section class="card history-grid" aria-label="Riwayat">
          <div><h2 class="mini-title">Riwayat status</h2>${statusTimeline(report.history)}</div>
          <div><h2 class="mini-title">Tindakan tercatat</h2>${report.activity.length ? `<ol class="timeline">${report.activity.map(event => `<li><span class="pad" aria-hidden="true"></span><div>
            <strong>${staffActionText[event.action]}</strong><span class="meta">${escape(event.actor)}${event.assignee ? ` menugaskan ${escape(event.assignee)}` : ''}${event.createdAt ? ` · ${escape(formatMessageTime(event.createdAt))}` : ''}</span>
            ${event.reason ? `<p>${escape(event.reason)}</p>` : ''}</div></li>`).join('')}</ol>` : '<p class="empty-line">Belum ada tindakan petugas</p>'}</div>
        </section>
      </div>
      <aside class="action-panel">
        <section class="card stack" aria-labelledby="case-actions">
          <h2 class="card-title" id="case-actions">Tindakan petugas</h2>
          <div class="assignee-row">${report.assignee ? `<span class="avatar" aria-hidden="true">${escape(report.assignee.slice(0, 1).toUpperCase())}</span>` : ''}<div><span class="muted">Penanggung jawab utama</span><strong>${escape(report.assignee || 'Belum ditugaskan')}</strong></div></div>
          ${staffActions(report)}
          <div>${action('Perbarui laporan', 'reload-staff', 'ghost small', 'refresh-cw')}</div>
        </section>
      </aside>
    </div>`;
}

const staffActionText = {
  verify: 'Mulai verifikasi', assign: 'Tetapkan penanggung jawab', escalate: 'Alihkan ke dosen pembina',
  close: 'Tutup administratif', resolve: 'Selesaikan penanganan',
  'request-info': 'Minta klarifikasi', note: 'Tambah catatan internal',
};
const staffActionIcons = {
  verify: 'list-checks', assign: 'user-round-check', escalate: 'scale', close: 'x', resolve: 'circle-check',
  'request-info': 'message-square', note: 'sticky-note',
};
const staffActionHints = {
  assign: 'Status berubah menjadi Ditindaklanjuti dan laporan ditangani petugas yang dipilih',
  escalate: 'Laporan dialihkan ke dosen pembina. Alasan hanya terlihat oleh petugas',
  close: 'Status berubah menjadi Ditutup tanpa tindak lanjut. Alasan tampil di halaman pelacakan pelapor',
  resolve: 'Status berubah menjadi Selesai. Hasil tampil di halaman pelacakan pelapor',
  'request-info': 'Status berubah menjadi Perlu informasi sampai pelapor menjawab',
  note: 'Catatan hanya terlihat oleh petugas yang berwenang menangani laporan ini',
};

function staffActions(report) {
  if (!report.actions.length) return '<p class="empty-line">Tidak ada tindakan yang tersedia untuk akun ini</p>';
  const primary = ['verify', 'resolve', 'assign'].find(kind => report.actions.includes(kind));
  return `<div class="action-list">${report.actions.map(kind => {
    if (kind === 'assign' && !report.assignees.length) return '<p class="empty-line">Belum ada penanggung jawab yang dapat ditugaskan</p>';
    if (kind === 'escalate' && !report.escalationAssignees.length) return '<p class="empty-line">Belum ada pembina yang dapat menerima pengalihan</p>';
    const style = kind === 'close' ? 'danger' : kind === primary ? '' : 'secondary';
    return action(staffActionText[kind], `staff-action-${kind}`, style, staffActionIcons[kind]);
  }).join('')}</div>`;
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
  main.insertAdjacentHTML('beforeend', `<dialog class="dialog" aria-labelledby="dialog-title"><form id="staff-action-form" data-kind="${kind}">
      <div class="dialog-head"><h2 id="dialog-title">${staffActionText[kind]}</h2>${staffActionHints[kind] ? `<p class="muted small">${staffActionHints[kind]}</p>` : ''}</div>
      ${assigning ? `<div class="field"><div class="field-label"><label for="staff-assignee">Penanggung jawab</label></div><div class="select"><select id="staff-assignee" name="assigneeId" required><option value="">Pilih petugas</option>${candidates.map(person => `<option value="${escape(person.id)}">${escape(person.username)}</option>`).join('')}</select>${icon('chevron-down')}</div></div>` : ''}
      ${label ? field(textField, label, '', { type: 'textarea', required: true, max: 1600, counter: true }) : ''}
      <p class="error" role="alert" hidden></p>
      <div class="actions">${action('Batal', 'cancel-dialog', 'ghost')}<button class="button">Simpan tindakan</button></div>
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
        // The queue shell stays in place; only its rows change, so the page does not flash.
        const results = !reportId && !staffMessage ? main.querySelector('#queue-results') : null;
        if (results) {
          results.innerHTML = queueResults();
          if (focus) focusHeading();
        } else {
          show(focus);
        }
        if (restoreFilter) main.querySelector('.tab[aria-pressed="true"]')?.focus();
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
  const raw = String(data.get('tracking-code') ?? submitted?.code ?? '').trim().toUpperCase().replace(/^DEMO-/, '');
  // Codes are shown in groups of four, so spaces and dashes from a pasted code are ignored.
  const code = raw.replace(/[\s-]+/g, '');
  const errorLabel = form.querySelector('#tracking-error');
  if (code === trackingExample.replaceAll('-', '')) {
    tracked = structuredClone(trackingSample);
    trackedCode = undefined;
    go('laporan');
    return;
  }
  if (!/^[A-F0-9]{32}$/.test(code)) {
    errorLabel.textContent = 'Kode pelacakan terdiri dari 32 karakter berupa angka dan huruf A sampai F. Periksa kembali kode Anda.';
    errorLabel.hidden = false;
    form.querySelector('input, button').focus();
    return;
  }
  const buttons = [...form.querySelectorAll('button')];
  if (buttons[0].disabled) return;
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

function answerDemoRequest(text) {
  const now = new Date().toISOString();
  const resume = [...tracked.history].reverse().find(event => event.status !== 'needs_information')?.status ?? 'under_review';
  tracked.messages.push({ author: 'reporter', text, createdAt: now });
  tracked.status = resume;
  tracked.history.push({ status: resume, changedAt: now });
  tracked.pendingRequestId = null;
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
  if (input.dataset?.counter) {
    const counter = document.getElementById(input.dataset.counter);
    if (counter) counter.textContent = `${input.value.length}/${input.maxLength}`;
  }
  if (input.form?.id === 'report-form' && !['type', 'evidence'].includes(input.name || input.id) && !input.name?.startsWith('unknown-')) syncDraft(input.form);
});

document.addEventListener('change', event => {
  const input = event.target;
  if (input.id === 'reply-images') {
    const names = [...input.files].map(file => file.name);
    main.querySelector('#reply-images-status').textContent = names.length
      ? `${names.length} gambar dipilih: ${names.join(', ')}`
      : 'Belum ada gambar dipilih';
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
  if (form.id === 'reply-form' && !trackedCode && tracked?.status === 'needs_information') {
    answerDemoRequest(String(data.get('reply')).trim());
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
      status.textContent = 'Kode disalin';
    } catch {
      status.textContent = 'Salin manual dengan memilih teks kode, atau unduh kode';
    }
  }
  if (name === 'download') {
    downloadFile(new Blob([`LaporLab\n${submitted.code}\nSimpan kode ini dan jangan bagikan.\n`], { type: 'text/plain' }), 'laporlab-kode.txt');
  }
  if (name === 'queue') await loadStaffReports();
  if (name === 'reload-staff') await loadStaffReports(selected);
  if (name.startsWith('filter-')) {
    const status = name.slice('filter-'.length);
    caseFilter = status === 'all' ? '' : status;
    queuePage = 1;
    await loadStaffReports(undefined, { focus: false, restoreFilter: true });
  }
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

function closeMenu(returnFocus = false) {
  if (menu.getAttribute('aria-expanded') !== 'true') return;
  menu.setAttribute('aria-expanded', 'false');
  if (returnFocus && menu.offsetWidth) menu.focus();
}

window.addEventListener('hashchange', renderRoute);
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') === 'false'));
});
document.querySelector('#site-header').addEventListener('keydown', event => {
  if (event.key === 'Escape') closeMenu(true);
});
document.addEventListener('pointerdown', event => {
  if (!event.target.closest('#site-header')) closeMenu();
});
document.querySelector('#main-nav').addEventListener('click', event => {
  if (event.target.closest('a')?.hash === location.hash) closeMenu(true);
});
renderRoute(false);
