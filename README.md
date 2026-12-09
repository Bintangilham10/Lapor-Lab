# LaporLab

**Portal pelaporan integritas praktikum sebagai usulan solusi Program SAKSI.**

LaporLab merupakan proyek Kelompok 5 untuk mata kuliah Pendidikan Kewarganegaraan, Program Studi Teknik Komputer, Telkom University. Proyek ini menerapkan kanal pelaporan yang diusulkan dalam artikel *Ketika Kehadiran dan Nilai Dapat Dibeli: Survei Asisten tentang Praktik Suap dan Integritas Akademik dalam Praktikum di Laboratorium Teknik Komputer*.

> **Status proyek: pelaporan, dashboard, dan klarifikasi tersambung ke PostgreSQL.** Petugas dapat memverifikasi, menugaskan, mengalihkan, dan menutup laporan. Pelapor dapat menjawab klarifikasi dan melampirkan bukti tambahan melalui kode pelacakan.

## Tujuan dan cakupan

Menyediakan kanal tertutup untuk melaporkan dugaan suap atau pemberian imbalan, manipulasi presensi, manipulasi nilai, dan pelanggaran integritas praktikum lainnya. Pelapor dapat memantau perkembangan dan menjawab klarifikasi tanpa wajib membuat akun atau mencantumkan identitas.

- **Cakupan penelitian:** tiga laboratorium sebagaimana dijelaskan dalam artikel kelompok.
- **Cakupan solusi:** dapat diadopsi laboratorium di luar objek penelitian.
- **Rencana pengenalan:** demonstrasi proyek kepada koordinator pada lima laboratorium untuk menawarkan solusi dan memperoleh masukan.
- **Adopsi:** ditentukan oleh masing-masing laboratorium; proyek ini belum merupakan kanal resmi kampus atau bukti persetujuan adopsi.
- **Demonstrasi:** menggunakan laboratorium, akun, dan laporan simulasi yang diberi penanda jelas dan dipisahkan dari laporan sungguhan.

Satu aplikasi dirancang untuk mendukung beberapa laboratorium. Lab yang mengadopsi mempunyai konfigurasi anggota, administrator, Divisi Inti, serta dosen pembina masing-masing. Data dan kewenangan petugas dibatasi menurut laboratorium dan kasus.

Program SAKSI dalam artikel mencakup silang-cek berkala, akses rekap transparan, kanal pelaporan, sanksi berjenjang, dan integritas melalui edukasi. LaporLab berfokus pada **kanal pelaporan dan proses penanganannya**, bukan seluruh komponen program.

## Pengguna

| Pengguna | Identitas / keanggotaan | Kewenangan |
| --- | --- | --- |
| Pelapor Asisten | Nama dan/atau kode asisten opsional | Mengirim laporan, melacak perkembangan, menjawab klarifikasi, menambah bukti |
| Pelapor Praktikan | Nama dan/atau kelas opsional | Mengirim laporan, melacak perkembangan, menjawab klarifikasi, menambah bukti |
| Administrator Lab | Satu atau beberapa admin dengan akun masing-masing | Memeriksa kelengkapan, meminta informasi, meneruskan laporan, mengelola akun dan akses sesuai kewenangan |
| Divisi Inti Laboratorium | Koordinator, wakil koordinator, sekretaris, dan bendahara | Memeriksa substansi, melakukan tindak lanjut, mencatat hasil, dan menutup penanganan |
| Dosen Pembina | Pembina yang ditetapkan lab | Menangani dan menyelesaikan kasus yang dialihkan karena konflik kepentingan |

**Asisten/praktikan adalah jenis pelapor; anonim bukan peran terpisah.** Keduanya dapat mengosongkan identitas. Tidak perlu pilihan anonim tambahan pada formulir.

Divisi Inti menggunakan satu jenis dashboard dengan **akun terpisah untuk setiap anggota**, bukan satu kredensial bersama. Koordinator atau wakil biasanya memimpin penanganan; sekretaris dan bendahara dapat memantau laporan yang diizinkan. Satu anggota menjadi penanggung jawab utama per laporan, tanpa menghilangkan akses anggota inti lain yang berwenang. Semua tindakan dicatat atas nama pelakunya.

## Alur utama

```mermaid
flowchart TD
    A[Pelapor memilih Asisten atau Praktikan] --> B[Isi identitas opsional]
    B --> C[Isi kejadian, pihak terlapor, dan bukti]
    C --> D[Periksa kembali dan kirim]
    D --> E[Terima kode pelacakan rahasia]
    D --> F[Pemeriksaan pihak terlapor dan pembatasan akses]
    F --> G[Admin berwenang memeriksa kelengkapan]
    G --> H{Informasi cukup?}
    H -->|Belum| I[Minta informasi tambahan]
    I --> J[Pelapor menjawab melalui halaman pelacakan]
    J --> G
    H -->|Ya| K{Anggota Divisi Inti terlapor?}
    K -->|Tidak| L[Divisi Inti menangani]
    K -->|Ya| M[Dosen Pembina menangani]
    F -->|Tidak tersedia petugas internal yang netral| M
    L --> N[Catat tindakan dan hasil]
    M --> N
    N --> O[Selesai atau ditutup dengan alasan]
    E --> P[Pelapor memantau status dan pesan]
```

Kelengkapan laporan tidak otomatis membuktikan dugaan. Penanganan mencakup pemeriksaan bukti dan klarifikasi sebelum pencatatan hasil.

## Formulir laporan

### A. Jenis dan identitas pelapor

| Kolom | Ketentuan |
| --- | --- |
| Jenis pelapor | Wajib: Asisten Laboratorium atau Praktikan |
| Nama pelapor | Opsional untuk keduanya |
| Kode asisten pelapor | Opsional; hanya ditampilkan untuk pelapor asisten |
| Kelas | Opsional; hanya ditampilkan untuk pelapor praktikan |

Teks bantuan: **“Identitas tidak wajib diisi. Kosongkan jika ingin melapor secara anonim.”**

Anonim pada rancangan ini berarti identitas tidak diwajibkan dalam formulir, bukan jaminan anonimitas teknis menyeluruh. Kebijakan pencatatan server dan metadata harus ditetapkan sebelum menerima laporan nyata.

### B. Kejadian

| Kolom | Ketentuan |
| --- | --- |
| Laboratorium | Demo menggunakan satu konteks lab tanpa pilihan lab pada formulir |
| Pihak yang dilaporkan | Wajib memberikan identitas atau informasi pengenal yang diketahui; bisa lebih dari satu pihak |
| Tanggal kejadian | Wajib; tersedia penanda jika tanggal merupakan perkiraan |
| Lokasi / konteks praktikum | Wajib dijelaskan |
| Kategori | Wajib dipilih |
| Kronologi | Wajib diisi secara rinci |

Kategori awal:

- Dugaan suap atau pemberian imbalan.
- Manipulasi presensi.
- Manipulasi nilai.
- Pelanggaran integritas lainnya.

Panduan kronologi:

> Jelaskan apa yang terjadi, siapa yang terlibat, kapan dan di mana kejadian berlangsung, bagaimana prosesnya, serta dari mana Anda mengetahui kejadian tersebut. Bedakan hal yang Anda lihat atau alami langsung dengan informasi dari orang lain.

### C. Beberapa pihak terlapor

Jenis terlapor pada formulir adalah asisten dan praktikan. Satu laporan dapat menyebut beberapa orang sesuai kejadian. Jabatan seperti administrator dan anggota Divisi Inti diperiksa dari identitas asisten.

- Asisten: isi nama atau kode asisten yang diketahui.
- Praktikan: isi nama, NIM, kelas, atau keterangan pengenal yang diketahui. Tidak perlu menampilkan daftar seluruh mahasiswa.
- Sediakan pilihan **“Tidak tahu identitas lengkap”** dan **“Tidak ada dalam daftar”**.
- Sediakan tombol **“Tambah pihak terlapor”**.
- Bedakan label **kode asisten pelapor** dengan **kode asisten terlapor**.

Identitas terlapor yang belum jelas diperiksa melalui akses terbatas sebelum laporan dibagikan kepada petugas lainnya.

### D. Bukti pendukung

- **Minimal satu gambar bukti wajib**. Pelapor boleh memilih lebih dari satu gambar.
- Kronologi serta informasi pendukung harus jelas dan dapat diperiksa.
- Setiap lampiran dapat diberi penjelasan hubungannya dengan kejadian.
- Jelaskan apa yang terlihat pada gambar dan kaitannya dengan kejadian.
- Admin dapat meminta tambahan informasi atau bukti sebelum laporan diteruskan.

Teks bantuan:

> Lampirkan minimal satu gambar yang jelas. Jelaskan bagian yang mendukung laporan. Hindari menyertakan informasi pribadi yang tidak berkaitan dengan kejadian.

Jenis berkas, batas ukuran, jumlah lampiran, dan penanganan metadata gambar belum ditetapkan.

### E. Pemeriksaan akhir

Pelapor melihat ringkasan, dapat memperbaiki isian, lalu menyetujui pernyataan bahwa laporan disampaikan dengan jujur berdasarkan informasi yang diketahuinya sebelum mengirim.

## Halaman pelapor

```text
Beranda
├── Tentang LaporLab dan Program SAKSI
├── Buat Laporan
├── Lacak Laporan
└── Panduan Pelaporan

Buat Laporan
├── Jenis dan identitas pelapor
├── Detail kejadian dan pihak terlapor
├── Bukti pendukung
└── Periksa dan kirim

Konfirmasi Pengiriman
├── Kode pelacakan rahasia
├── Salin / unduh kode
└── Buka pelacakan

Lacak Laporan
├── Masukkan kode rahasia
├── Status dan riwayat perkembangan
├── Detail laporan sendiri
├── Pesan petugas dan jawaban pelapor
├── Bukti tambahan
└── Hasil / alasan penutupan
```

Pelapor tidak wajib membuat akun. Kode pelacakan harus sulit ditebak karena berfungsi sebagai akses rahasia, bukan sekadar nomor urut. Kode disimpan oleh pelapor dan tidak dibagikan. Untuk laporan anonim, kode yang hilang tidak dapat dipulihkan melalui identitas yang tidak dikumpulkan.

## Portal petugas

Satu halaman login menampilkan menu berdasarkan peran dan laboratorium petugas.

| Dashboard | Menu utama |
| --- | --- |
| Administrator Lab | Ringkasan, laporan masuk, pemeriksaan kelengkapan, klarifikasi, penerusan / penugasan, pengelolaan akun |
| Divisi Inti Laboratorium | Ringkasan, laporan yang diizinkan, tugas saya, tindak lanjut, hasil penanganan, arsip |
| Dosen Pembina | Laporan eskalasi, detail dan bukti, klarifikasi, penugasan, tindak lanjut, hasil dan arsip |

Detail laporan memuat kronologi, bukti, identitas pelapor jika diisi dan aksesnya diizinkan, status, penanggung jawab, percakapan, catatan internal, serta riwayat tindakan.

**Pesan untuk pelapor dan catatan internal dibuat terpisah.** Identitas pelapor hanya ditampilkan kepada petugas yang berwenang dan membutuhkannya untuk menangani kasus.

## Status dan penutupan

| Status | Makna |
| --- | --- |
| Diterima | Laporan berhasil dikirim |
| Diverifikasi | Kelengkapan dan kejelasan sedang diperiksa |
| Perlu informasi | Menunggu klarifikasi atau bukti tambahan dari pelapor |
| Ditindaklanjuti | Divisi Inti atau pembina sedang menangani |
| Selesai | Penanganan selesai dan hasil dicatat |
| Ditutup tanpa tindak lanjut | Proses tidak dilanjutkan dengan alasan tercatat |

Setelah pelapor menjawab permintaan informasi, laporan kembali ke tahap pemeriksaan atau penanganan sebelumnya. Status **Selesai** tidak otomatis menyatakan terlapor terbukti bersalah.

Kewenangan penutupan:

- Admin: penutupan administratif, seperti duplikat atau di luar lingkup.
- Divisi Inti: hasil penanganan kasus biasa.
- Dosen pembina: hasil penanganan kasus yang dialihkan kepadanya.
- Semua penutupan mencantumkan alasan atau hasil yang dapat dibaca pelapor, tanpa membuka catatan internal atau informasi pihak lain yang tidak perlu.

## Konflik kepentingan dan akses

| Kondisi | Jalur penanganan |
| --- | --- |
| Asisten / praktikan dilaporkan | Admin berwenang memeriksa, Divisi Inti menindaklanjuti |
| Administrator dilaporkan | Admin lain yang tidak terlibat memeriksa; jika tidak tersedia, dialihkan ke pembina |
| Salah satu anggota Divisi Inti dilaporkan | **Wajib dialihkan ke dosen pembina**, bukan diselesaikan anggota inti lainnya |
| Konflik kepentingan luas / tidak ada petugas internal netral | Dosen pembina |
| Dosen pembina ikut dilaporkan | Pengganti berwenang perlu ditetapkan sebelum penggunaan nyata |

Aturan rancangan:

1. Petugas terlapor tidak dapat membuka kasusnya melalui akun petugas, termasuk detail, bukti, identitas pelapor, pesan, dan catatan internal.
2. Pembatasan diperiksa sebelum laporan ditampilkan kepada petugas; menyembunyikan tombol di frontend tidak cukup.
3. Hak mengelola akun tidak otomatis memberikan akses ke seluruh laporan atau izin menaikkan hak sendiri.
4. Semua akses dibatasi menurut laboratorium, peran, penugasan, dan konflik kepentingan.
5. Perubahan status, penugasan, pengalihan, serta hasil dicatat beserta pelakunya.
6. Usulan untuk kasus eskalasi: akses detail dibatasi kepada pembina dan petugas netral yang ditunjuk. Matriks akses rinci difinalisasi sebelum implementasi.
7. Jika pembina belum dikonfigurasi, tampilkan kebutuhan penetapan pembina; jangan menyatakan laporan telah diteruskan.

Laporan bukan postingan publik. Jika statistik ditambahkan, gunakan rekap tanpa identitas dan rincian yang mengungkap kasus.

## Teknologi yang disepakati

| Bagian | Teknologi |
| --- | --- |
| Frontend | HTML, CSS, JavaScript tanpa framework frontend |
| Animasi frontend | GSAP ScrollTrigger untuk seksi beranda dan alur Cara kerja, Motion untuk kode pelacakan di tanda terima, Lenis untuk roda scroll desktop, dan CSS untuk kemunculan halaman serta jalur status |
| Huruf dan ikon | IBM Plex Sans dan IBM Plex Mono (OFL-1.1) dari paket `@fontsource`, disajikan oleh Express sendiri; ikon Lucide (ISC) sebagai sprite SVG di `index.html` |
| Gambar | Gambar hero meja praktikum dibuat dengan Figma AI dan disimpan sebagai WebP di `frontend/assets/img/` |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Bukti gambar | Penyimpanan berkas privat; database menyimpan metadata dan keterkaitannya dengan laporan |
| Kontrol versi | Git dan GitHub |

```text
Browser: HTML + CSS + JavaScript
                  |
                  v
          Backend Node.js + Express
                  |
                  +-- PostgreSQL: akun, laporan, pesan, riwayat
                  |
                  +-- Penyimpanan privat: bukti gambar
```

Frontend mengakses data melalui backend. Backend menangani validasi, autentikasi petugas, pemeriksaan akses, dan aturan proses. Bukti tidak disajikan sebagai berkas publik; pengambilannya melalui pemeriksaan akses.

PostgreSQL dipilih karena data saling berhubungan dan membutuhkan konsistensi, misalnya perubahan status beserta pencatatan riwayat dalam satu transaksi. Penyedia hosting, penyimpanan produksi, metode sesi login, pustaka akses database, dan versi dependensi akan dipilih pada tahap implementasi.

## Rancangan data awal

[ERD alur kirim dan lacak](docs/erd-reports.md) mendokumentasikan skema PostgreSQL untuk satu konteks lab: laporan, pihak terlapor, lampiran, dan riwayat status.

Tabel berikut adalah daftar entitas konseptual, **belum ERD atau skema final**.

| Entitas | Fungsi |
| --- | --- |
| Laboratorium | Konfigurasi dan identitas lab |
| Petugas | Akun login masing-masing petugas |
| Keanggotaan / peran | Hubungan akun dengan lab, peran, dan jabatan |
| Laporan | Jenis pelapor, identitas opsional, kejadian, kategori, dan status |
| Pihak terlapor | Beberapa pihak per laporan; terkait akun petugas jika identitas cocok |
| Lampiran | Metadata dan lokasi privat bukti awal / tambahan |
| Penugasan | Penanggung jawab serta riwayat pengalihan |
| Pesan klarifikasi | Percakapan pelapor dengan petugas |
| Catatan penanganan | Catatan internal dan hasil |
| Riwayat aktivitas | Pelaku, waktu, dan tindakan |

Koordinator, wakil, sekretaris, dan bendahara menggunakan peran Divisi Inti; jabatan menjadi keterangan keanggotaan. Pelapor tidak membutuhkan akun petugas. Identitas yang tidak diisi tetap kosong.

## Penyimpanan dan demonstrasi

- Pisahkan data simulasi dari data operasional.
- Jangan memasukkan bukti nyata, identitas pelapor, kredensial, atau salinan database ke repositori.
- Batasi akses identitas dan bukti berdasarkan kebutuhan penanganan.
- Durasi penyimpanan, kewenangan penghapusan, pencadangan, serta kebijakan log / metadata harus ditetapkan bersama lab yang mengadopsi; penyimpanan tanpa batas belum disepakati.
- Mekanisme dan prosedur tersebut belum diimplementasikan.

## Ruang lingkup versi pertama

- Beranda, panduan, dan informasi Program SAKSI.
- Pelaporan asisten / praktikan dengan identitas opsional.
- Beberapa pihak terlapor dalam satu laporan.
- Bukti gambar dan klarifikasi privat.
- Pelacakan menggunakan kode rahasia.
- Dashboard admin, Divisi Inti, dan pembina.
- Pemeriksaan kelengkapan, penugasan, eskalasi, dan penutupan.
- Riwayat status dan tindakan.
- Data simulasi untuk presentasi.

Belum termasuk forum publik, integrasi presensi / nilai, penetapan sanksi otomatis, serta implementasi seluruh Program SAKSI.

## Tahapan pengerjaan

Rancangan UI/UX tersedia dalam [galeri 30 artboard](docs/design/index.html), [paket SVG untuk Figma](docs/design/laporlab-ui-ux-svg.zip), dan [spesifikasi UI/UX](docs/ui-ux.md). Revisi selama pengembangan mengikuti [arah desain](DESIGN.md). Ini desain statis dengan data simulasi; belum berupa prototipe Figma interaktif atau implementasi halaman aplikasi.

1. Dokumentasikan konsep dan teknologi dalam README ini.
2. Finalisasi matriks hak akses dan aturan yang masih terbuka.
3. Buat ERD serta rancangan database.
4. Buat rancangan tampilan halaman pelapor dan portal petugas.
5. Implementasikan frontend, backend, dan database.
6. Uji alur utama, beberapa terlapor, batas antar-lab, akses bukti, serta eskalasi konflik kepentingan.
7. Siapkan demonstrasi dan panduan penggunaan.
8. Sesuaikan konfigurasi dan kebijakan dengan lab yang bersedia mengadopsi.

### Keputusan yang masih terbuka

- Nama lab, daftar anggota, serta pembina untuk penggunaan nyata.
- Pengganti jika pembina terlibat atau tidak tersedia.
- Matriks akses detail kasus eskalasi dan hak pengelolaan akun.
- Format, jumlah, ukuran, validasi, serta metadata lampiran.
- Masa penyimpanan, pencadangan, penghapusan, dan kebijakan log.
- Prosedur jika pelapor tidak merespons, pembukaan kembali laporan, dan target waktu layanan.
- Hosting, penyimpanan produksi, serta detail autentikasi dan dependensi.

## Menjalankan proyek

Lihat [panduan demo presentasi](docs/demo-presentasi.md) untuk menyiapkan tiga laporan fiktif, mencoba akun petugas, dan mengimpor koleksi Postman.

Prasyarat: Node.js 24 LTS, npm, dan Docker Desktop dengan Linux containers untuk PostgreSQL lokal. HTML, CSS, dan JavaScript berjalan langsung tanpa proses build frontend.

Jalankan melalui Express untuk melihat animasi. Express menyajikan pustaka dari paket npm lokal. Saat halaman dibuka langsung sebagai file HTML atau pengaturan kurangi gerakan aktif, halaman tetap memakai scroll bawaan browser.

```powershell
npm ci
npm run setup:env
npm run db:up
npm run db:migrate
npm run db:check
npm run dev
```

Buka **http://127.0.0.1:3000**. Buat laporan dengan data contoh dan gambar JPG, PNG, atau WebP. Simpan kode 32 karakter yang ditampilkan, muat ulang browser, lalu masukkan kode ke **Lacak laporan**. Laporan terhubung ke PostgreSQL dan gambar tersimpan di `storage/uploads/` di luar direktori publik. Jalankan Express untuk mengirim dan melacak laporan; membuka `frontend/index.html` langsung hanya cocok untuk melihat tampilan dan mencoba simulasi petugas.

Untuk mencoba portal petugas, buat akun lokal setelah menjalankan migrasi:

```powershell
npm run staff:create -- admin admin
npm run staff:create -- inti inti
npm run staff:create -- pembina pembina
```

Argumen pertama adalah username dan argumen kedua adalah peran. Perintah mencetak password acak sekali saat akun dibuat. Setiap password disimpan sebagai hash Argon2id. Akun yang sudah ada dipertahankan. Jalankan `npm run setup:env` pada instalasi lama untuk menambahkan secret sesi, lalu jalankan ulang server agar membaca konfigurasi tersebut.

Setelah masuk, cookie `HttpOnly` mengacu pada sesi di PostgreSQL yang berlaku sampai empat jam. Endpoint sesi membaca ulang peran dan status aktif akun dari database. Antrean dashboard menampilkan laporan tersimpan yang boleh diakses akun tersebut. Tombol **Gunakan kode contoh** hanya membuka skenario klarifikasi simulasi di halaman pelacakan.

Daftarkan nama atau kode yang dipakai dalam praktikum agar laporan dapat dicocokkan dengan akun petugas. Contoh untuk akun lokal Divisi Inti:

```powershell
npm run staff:alias -- inti AST-03
npm run staff:alias -- inti "Koordinator Demo"
```

Username juga diperiksa. Pencocokan memakai teks yang sama tanpa membedakan huruf besar dan kecil atau spasi berulang. Variasi nama perlu didaftarkan. Jika pelapor menandai identitas asisten belum diketahui, kasus masuk antrean pembina untuk pemeriksaan terbatas. Jika terlapor cocok dengan anggota Divisi Inti, kasus masuk langsung ke antrean pembina. Petugas yang cocok dengan terlapor tidak mendapat akses. Kasus yang hanya bisa ditangani pembina menunggu sampai tersedia pembina netral.

Admin membuka laporan biasa, memilih **Mulai verifikasi**, lalu menetapkan penanggung jawab Divisi Inti, mengalihkan ke pembina dengan alasan, atau menutup secara administratif. Pembina dapat memverifikasi dan menugaskan laporan yang masuk langsung ke antreannya. Penanggung jawab Divisi Inti atau pembina mencatat hasil melalui **Selesaikan penanganan**. Alasan pengalihan tercatat di portal petugas. Alasan penutupan dan hasil akhir tampil lewat kode pelacakan.

Saat laporan diperiksa atau ditangani, petugas yang berwenang dapat memilih **Minta klarifikasi**. Status berubah menjadi **Perlu informasi**. Pelapor memasukkan kode pelacakan, membaca pertanyaan, lalu mengirim jawaban dengan maksimal lima gambar opsional. Setiap gambar maksimal 5 MiB. Satu permintaan menerima satu jawaban. Jawaban dan lampiran menyatu dalam satu transaksi, dan status kembali otomatis ke tahap sebelumnya. **Tambah catatan internal** menyimpan catatan di bagian khusus portal petugas. Catatan itu tidak dikirim ke pelacakan.

| Endpoint | Isi permintaan |
| --- | --- |
| `POST /api/reports` | Multipart dengan kolom JSON `report` dan 1–5 file `images`, maksimal 5 MiB per file. Pengiriman ulang dengan kunci dan isi yang sama mengembalikan kode yang sama. |
| `POST /api/reports/track` | JSON `{ code }`. Mengembalikan kategori, tanggal kejadian, status, riwayat, hasil, dan daftar lampiran. |
| `POST /api/reports/reply` | Multipart `reply` berisi JSON `{ code, requestId, requestKey, text }`, serta hingga lima file opsional `images`. Mengembalikan pelacakan yang diperbarui. |
| `POST /api/reports/attachment` | JSON `{ code, attachmentId }`. Bukti hanya dikirim jika lampiran milik laporan dengan kode tersebut. |
| `POST /api/staff/login` | JSON `{ username, password }`. Membuka sesi petugas jika akun aktif dan password cocok. |
| `GET /api/staff/session` | Cookie sesi. Mengembalikan username dan peran akun aktif. |
| `POST /api/staff/logout` | JSON `{}` dan cookie sesi. Mengakhiri sesi petugas. |
| `GET /api/staff/reports` | Antrean petugas sesuai peran dan konflik kepentingan. Opsional `status` dan `page`. |
| `GET /api/staff/reports/:reportId` | Detail laporan, riwayat, tindakan, dan daftar petugas yang dapat ditugaskan. |
| `GET /api/staff/reports/:reportId/attachments/:attachmentId` | Unduh privat berdasarkan sesi dan akses laporan. |
| `POST /api/staff/reports/:reportId/actions` | `verify`, `assign`, `escalate`, `close`, `resolve`, `request-info`, atau `note`. Penugasan memerlukan `assigneeId`. Eskalasi dan penutupan memerlukan `reason`. Klarifikasi dan catatan memerlukan `text`. |

Kode ada di badan permintaan dan hanya hash kode disimpan di database. Pembatasan permintaan berjalan per IP di memori satu proses Express. Simpan volume PostgreSQL beserta folder bukti saat mencadangkan laporan.

Endpoint `/api/health` memeriksa server. Untuk memeriksa PostgreSQL secara terpisah, jalankan `npm run db:check`.

`npm run setup:env` membuat `.env` dengan password database lokal acak dan tidak menimpa konfigurasi yang sudah ada. `.env` tidak masuk Git. PostgreSQL berjalan pada `127.0.0.1:5433` dengan volume Docker persisten. Jangan mengganti kredensial `.env` untuk volume yang sudah terinisialisasi tanpa mengubah kredensial database juga.

```powershell
npm test
npm run test:workflow
npm run db:down
```

`test:workflow` menguji alur lengkap dengan database PostgreSQL sementara. Jalankan sebelum `db:down`, yang menghentikan database tanpa menghapus datanya. `db:migrate` menerapkan skema dan mencatat migrasi yang sudah berjalan.

### Online melalui domain sendiri (Cloudflare Tunnel)

Laptop menjalankan aplikasi dan Cloudflare Tunnel meneruskan pengunjung domain ke container. Tidak perlu VPS, IP publik, atau membuka port router. HTTPS disediakan Cloudflare.

1. Daftar Cloudflare (paket Free), pilih **Add a domain**, lalu masukkan domain.
2. Di panel registrar domain, ganti nameserver dengan dua nameserver dari Cloudflare. Tunggu sampai Cloudflare menandai domain **Active**.
3. Buka **Zero Trust → Networks → Tunnels → Create a tunnel**, pilih **Cloudflared**, beri nama, lalu salin token dari perintah instalasi (teks panjang setelah `--token`).
4. Pada tab **Public hostname**, isi domain dan atur service ke `HTTP` dengan URL `app:3000`.
5. Tempel token ke `CLOUDFLARE_TUNNEL_TOKEN` di `.env`, lalu jalankan:

```powershell
docker compose -f compose.yaml -f compose.tunnel.yaml up -d
docker compose -f compose.yaml -f compose.tunnel.yaml logs tunnel
```

Log yang memuat `Registered tunnel connection` menandakan domain sudah tersambung. Mode ini menjalankan Express dengan `NODE_ENV=production`, sehingga cookie petugas hanya dikirim lewat HTTPS. Masuk ke portal petugas melalui domain, bukan `http://127.0.0.1:3000`. Permintaan `http://` melalui domain dialihkan ke `https://`. Container aplikasi berjalan sebagai user `node` tanpa hak root dan tanpa Linux capabilities. Untuk kembali ke mode pengembangan, jalankan `docker compose -f compose.yaml -f compose.tunnel.yaml down` lalu `docker compose up -d`.

Situs hanya dapat diakses selama laptop menyala, tidak dalam mode sleep, dan Docker Desktop berjalan. Database dan bukti tetap tersimpan di laptop. Cadangkan keduanya secara rutin:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
```

Skrip menyimpan `laporlab.dump` (format `pg_dump -Fc`) dan `uploads.zip` di `backups\<waktu>\`. Folder ini diabaikan Git. Isinya data laporan asli, jadi salin ke drive terenkripsi. Untuk memulihkan, salin dump ke container lalu jalankan `pg_restore --clean --if-exists -U laporlab -d laporlab /tmp/laporlab.dump`, dan ekstrak `uploads.zip` ke `storage/uploads/`.

Cloudflare membuka HTTPS di jaringannya sebelum meneruskan permintaan ke laptop, sehingga isi laporan melewati Cloudflare. Pertimbangkan hal ini dalam kebijakan pencatatan sebelum menerima laporan nyata.

### Struktur direktori

```text
frontend/
  index.html                 Halaman utama demo frontend
  assets/css/style.css       Gaya dan tata letak responsif
  assets/js/app.js           Alur pelapor dan portal petugas simulasi
backend/src/
  app.js                     Express, header keamanan, static frontend
  server.js                  Server HTTP dan shutdown
  config/database.js         Pool koneksi PostgreSQL
  routes/reports.js          API kirim, lacak, dan unduh bukti
  controllers/               Disiapkan untuk penanganan request
  services/                  Disiapkan untuk aturan proses
  middleware/                Disiapkan untuk autentikasi dan otorisasi
  validators/                Disiapkan untuk validasi formulir
database/
  migrations/                Disiapkan untuk migrasi SQL
  seeds/                     Disiapkan untuk data simulasi
storage/uploads/             Bukti privat; tidak dilayani sebagai static
scripts/
  setup-env.js               Membuat konfigurasi lokal
  check-db.js                Memeriksa koneksi database
  backup.ps1                 Mencadangkan database dan bukti ke backups/
tests/app.test.js            Pemeriksaan server dan batas berkas publik
docs/                        Disiapkan untuk ERD dan rancangan halaman
compose.yaml                 PostgreSQL lokal melalui Docker
compose.tunnel.yaml          Publikasi lewat Cloudflare Tunnel
.env.example                 Contoh konfigurasi tanpa rahasia
package.json                 Dependensi dan perintah proyek
package-lock.json            Versi dependensi untuk instalasi konsisten
```

### Dependensi awal

| Paket | Tujuan | Status |
| --- | --- | --- |
| Express | Server HTTP dan routing | Digunakan |
| pg | Koneksi PostgreSQL | Digunakan pada pemeriksaan database |
| Helmet | Header keamanan HTTP | Digunakan |
| Zod | Validasi masukan | Terpasang; integrasi fitur menyusul |
| express-rate-limit | Pembatasan permintaan | Terpasang; konfigurasi menyusul |
| express-session + connect-pg-simple | Sesi login petugas yang disimpan di PostgreSQL | Digunakan |
| argon2 | Hash password petugas | Terpasang; autentikasi belum tersedia |
| Multer | Penerimaan unggahan | Membatasi jumlah dan ukuran gambar bukti |

Pengujian menggunakan `node:test` bawaan Node.js. Berkas `.gitkeep` mempertahankan direktori yang masih kosong di Git. Folder `.tools` hanya alat pembacaan PDF lokal dari tahap penelitian, bukan dependensi aplikasi dan tidak masuk Git.

## Tim dan dokumen acuan

**Kelompok 5:** Roy Aldonit Zidomi, Juanda Sitorus, Muhammad Akbar Alghifari, Ruben Alfa Richie, dan Bintang Ilham Pratama.

**Dosen pengampu:** Dr. Epin Saepudin, M.Pd.

Dokumen acuan yang diberikan tim:

- `ARTIKEL KEWARGANEGARAAN_ KELOMPOK 5.pdf`
- `Bukti Publikasi Artikel_KELOMPOK 5.pdf`

Dokumen tersebut menjadi bahan konteks penelitian; aturan produk pada README ini mengikuti hasil diskusi tim. PDF bukti publikasi memuat tulisan “Kelompok 4”, sedangkan artikel dan identitas proyek menyebut “Kelompok 5”; penamaan dokumen perlu diselaraskan oleh tim.

Repositori: [Bintangilham10/Lapor-Lab](https://github.com/Bintangilham10/Lapor-Lab).
