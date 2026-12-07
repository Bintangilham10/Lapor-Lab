# Spesifikasi UI/UX LaporLab

Status: tersedia 30 artboard SVG statis untuk ditinjau dan diimpor ke Figma, meliputi 20 layar desktop/komponen dan 10 layar mobile. Buka [galeri desain](design/index.html) atau [paket SVG](design/laporlab-ui-ux-svg.zip). Revisi anti-slop 6 Desember 2026 mengikuti [arah desain](../DESIGN.md). Belum ada file atau tautan Figma langsung yang dibuat, dan hasil impor Figma belum diverifikasi. Dokumen ini melengkapi aturan produk di README, bukan mengubah hak akses.

Desain SVG berisi bentuk dan teks; Auto Layout, komponen Figma, serta koneksi prototipe perlu dibuat setelah impor. Alur tautan ada di [panduan impor](design/IMPORT-FIGMA.txt). Alur formulir mobile lengkap, menu mobile, serta keadaan kosong/memuat/gagal sudah digambar. Formulir edit akun, detail penanganan mobile, dan variasi tablet masih perlu dikembangkan. Generator sumber berada di `scripts/generate-ui-design.py`.

## Fokus desain

Prioritaskan perjalanan pelapor: memahami layanan, menulis kejadian dengan jelas, mengirim, menyimpan kode rahasia, dan memantau penanganan. Setelah alur tersebut jelas, desain portal petugas yang menggunakan data laporan yang sama.

Arah visual awal: hijau tua, putih, abu-abu terang, tipografi sans-serif, ruang antarelemen yang cukup. Gaya ini merupakan usulan desain dan dapat direvisi saat ditinjau.

## Struktur file Figma yang direncanakan

1. Ringkasan produk dan peta alur.
2. Fondasi visual dan komponen.
3. Pelapor desktop.
4. Pelapor mobile.
5. Portal petugas desktop.
6. Portal petugas mobile.
7. Prototipe dan catatan interaksi.

Semua nama, laboratorium, laporan, dan gambar dalam desain harus berupa data simulasi yang jelas ditandai. Gunakan nama seperti “Laboratorium Demo”, “Asisten A”, dan “Praktikan B”. Jangan memakai data tuduhan nyata.

## Fondasi visual awal

| Elemen | Usulan |
| --- | --- |
| Warna utama | Hijau tua #173C35 |
| Tombol utama | Hijau #17624F, teks putih |
| Latar | #F3F6F3 |
| Permukaan | Putih #FFFFFF |
| Teks utama | #182E28 |
| Teks pendukung | #53675F |
| Batas input / kontrol | #71847B |
| Error | #B42318 dengan teks penjelas |
| Font | Arial atau sans-serif sistem |
| Teks isi | 16 px; label 14–16 px |
| Jarak | Kelipatan 4 dan 8 px |
| Frame | Desktop 1440 px dan mobile 390 px; layout harus tetap berfungsi pada 320 px |

Komponen: tombol utama/sekunder, input, textarea, pilihan jenis pelapor, select, kartu terlapor, unggahan, badge status, tabel/kartu laporan, tab, timeline, pesan, dialog konfirmasi, serta empty/error/loading state.

Status dibedakan dengan teks selain warna. Input memiliki label tetap, penanda wajib/opsional, bantuan, dan pesan error di dekat kolom. Target sentuh setidaknya 44 × 44 px, termasuk area label checkbox/radio. Fokus keyboard di aplikasi tetap perlu implementasi; gambar statis tidak membuktikan aksesibilitas aplikasi. Pengukuran kontras dan batas teks pada artboard dicatat dalam laporan anti-slop.

## Layar pelapor

| ID | Layar | Isi dan tindakan utama |
| --- | --- | --- |
| P01 | Beranda | Nama LaporLab, tujuan, penanda demonstrasi, Buat Laporan, Lacak Laporan, cara kerja, panduan |
| P02 | Jenis pelapor | Pilih lab dan Asisten/Praktikan; identitas opsional sesuai pilihan; lanjut |
| P03 | Kejadian | Daftar terlapor yang dapat ditambah, tanggal/perkiraan, kategori, lokasi/konteks, kronologi |
| P04 | Bukti | Unggah beberapa gambar, penjelasan per gambar, pratinjau/hapus sebelum kirim, informasi pendukung jika tanpa gambar |
| P05 | Tinjau laporan | Ringkasan setiap bagian, tombol ubah, pernyataan kejujuran, Kirim Laporan |
| P06 | Berhasil | Kode rahasia, salin/unduh kode, pengingat penyimpanan, Lacak Laporan |
| P07 | Masukkan kode | Kolom kode, penjelasan singkat, status memuat, error kode tidak valid |
| P08 | Detail pelacakan | Status, timeline, ringkasan, pesan petugas, jawaban dan bukti tambahan, hasil penanganan |
| P09 | Panduan | Lingkup laporan, cara menulis kronologi, identitas opsional, cara menyimpan kode |

### Perilaku penting formulir

- Asisten/praktikan adalah pilihan jenis pelapor; tidak ada peran “anonim” terpisah.
- Tampilkan “Identitas tidak wajib diisi. Kosongkan jika ingin melapor secara anonim.” Jangan menjanjikan anonimitas teknis menyeluruh.
- Gunakan label “Kode asisten pelapor” dan “Pihak yang dilaporkan” secara jelas.
- Tambahkan satu atau beberapa terlapor. Identitas yang tidak diketahui bisa dijelaskan lewat keterangan pengenal.
- Tampilkan petunjuk kronologi sebelum pengguna mengetik: apa, siapa, kapan, di mana, bagaimana, dan sumber pengetahuan.
- Pertahankan isian saat berpindah langkah dan ketika pengiriman gagal. Jangan menyimpan laporan sensitif ke localStorage secara otomatis.
- Setelah klik kirim, tampilkan proses dan cegah klik ganda. Halaman berhasil hanya muncul setelah server mengonfirmasi penerimaan.
- Batas unggahan dan format berkas mengikuti keputusan implementasi; jangan mengarang batas final di desain.
- Kode rahasia tidak ditampilkan pada URL. Tampilan kesalahan tidak membocorkan laporan lain.

## Layar petugas

| ID | Layar | Isi dan tindakan utama |
| --- | --- | --- |
| T01 | Login | Identitas akun, password, tampil/sembunyikan password, pesan gagal umum |
| A01 | Dashboard admin | Ringkasan operasional, laporan perlu diperiksa, permintaan informasi, filter lab/status |
| A02 | Verifikasi laporan | Detail kejadian, pihak terlapor, bukti, minta informasi, teruskan, tutup administratif dengan alasan |
| A03 | Anggota dan akun | Daftar anggota, jabatan, peran, status aktif; tindakan sesuai kewenangan |
| I01 | Dashboard Divisi Inti | Laporan yang diizinkan, tugas saya, penanggung jawab, status dan aktivitas |
| I02 | Penanganan | Bukti, pesan pelapor, catatan internal terpisah, penugasan, tindakan, hasil dan penutupan |
| D01 | Dashboard pembina | Laporan eskalasi yang diizinkan, alasan pengalihan, status |
| D02 | Detail eskalasi | Alur penanganan pembina dengan batas akses sesuai konflik kepentingan |

### Tata letak portal

Desktop: sidebar navigasi, header identitas dan lab, area ringkasan, lalu daftar/detail laporan. Detail memprioritaskan kronologi dan bukti; status serta tindakan ditempatkan pada panel pendamping.

Mobile: navigasi ringkas, kartu laporan menggantikan tabel lebar, detail satu kolom. Tindakan penting tetap berlabel jelas dan tidak menutupi konten.

### Hak akses dalam desain

- Satu desain dashboard Divisi Inti digunakan koordinator, wakil, sekretaris, dan bendahara; akun mereka terpisah.
- Anggota inti dapat memantau kasus yang diizinkan, dengan satu penanggung jawab utama.
- Kasus yang melibatkan anggota inti dialihkan ke pembina. Jangan menampilkan kasus tersebut kepada terlapor, termasuk lewat kartu, jumlah, pencarian, atau notifikasi yang membuka identitas kasus.
- Jika pembina belum ditetapkan, tampilkan keadaan “Penanganan membutuhkan pembina yang berwenang”, bukan klaim pengalihan berhasil.
- Pesan untuk pelapor dan catatan internal memiliki tab/form terpisah dan label penerima yang jelas.
- Dialog penutupan meminta alasan/hasil dan memperlihatkan bagian yang akan dibaca pelapor.
- UI mencerminkan hak akses dari backend; menyembunyikan menu bukan kontrol keamanan.

## Keadaan yang harus digambar

- Data kosong, memuat, gagal dimuat, dan coba lagi.
- Validasi kolom, unggahan gagal, serta pengiriman laporan gagal.
- Penyalinan kode berhasil/gagal dan unduhan kode.
- Kode pelacakan tidak valid.
- Perlu informasi, jawaban berhasil dikirim, hasil penutupan.
- Sesi petugas berakhir dan akses tidak tersedia tanpa mengungkap isi kasus.
- Eskalasi ke pembina dan pembina belum dikonfigurasi.

## Skenario prototipe untuk presentasi

1. Praktikan tanpa identitas melaporkan Asisten A dan Praktikan B, menambahkan bukti, lalu menyimpan kode.
2. Admin meminta kronologi tambahan; pelapor menjawab melalui halaman pelacakan.
3. Admin meneruskan kasus; Divisi Inti menindaklanjuti dan mencatat hasil.
4. Pelapor melihat hasil penanganan.
5. Laporan lain melibatkan anggota inti sehingga masuk ke jalur pembina.

## Hasil yang dituju

Frame desktop/mobile, komponen konsisten, interaksi prototipe, dan tautan file Figma yang dapat ditinjau setelah akses Figma tersedia. Implementasi frontend mengikuti desain yang telah ditinjau; spesifikasi ini sendiri bukan hasil desain Figma.
