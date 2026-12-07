# Arah desain LaporLab

Sumber: konsep pengguna dan alur di README, arah visual awal `docs/ui-ux.md`, serta izin revisi pada 6 Desember 2026. Ini arah kerja untuk draft, belum identitas resmi laboratorium atau kampus.

Reading this as: portal pelaporan praktikum untuk praktikan, asisten, dan petugas lab, dengan bahasa visual layanan yang tenang dan berorientasi tugas, dial ENERGY 1 / RHYTHM 2 / MOTION 1.

## Keputusan dan alasan

| Keputusan | Alasan |
| --- | --- |
| Hijau tua dan putih tetap digunakan | Menjaga kesinambungan rancangan yang sudah ditinjau tanpa menciptakan identitas baru |
| Hijau untuk tindakan utama | Membantu menemukan langkah selanjutnya di antara informasi kasus |
| Aksen hijau muda hanya untuk pilihan aktif | Memisahkan posisi navigasi, bukan menghias semua komponen |
| Nama LaporLab sebagai teks | Belum ada logo yang disetujui; simbol perisai bukan janji keamanan |
| Arial / sans-serif sistem | Teks formulir mudah dibaca, dapat dirender lokal, dan tidak bergantung font eksternal |
| Beranda menampilkan tugas lapor dan lacak | Pengguna datang untuk menyampaikan kejadian atau melihat penanganan, bukan membaca promosi |
| Dashboard berpusat pada antrean kasus | Petugas membutuhkan tindakan berikutnya, bukan angka statistik contoh |
| Kartu digunakan untuk laporan atau kelompok isian | Batas kartu menyatukan satu objek yang memang perlu diperiksa bersama |
| Garis tipis untuk pemisah; garis lebih gelap untuk input | Dekorasi tidak disamakan dengan batas kontrol yang harus terlihat |
| Teks status tetap ada selain warna | Status harus terbaca tanpa membedakan warna |
| Jarak antarbagian lebih besar dari jarak label-input | Menunjukkan hubungan antar informasi dalam formulir |
| Tombol mobile setidaknya 44 × 44 px | Tindakan tidak menjadi teks kecil yang sulit disentuh |
| Bahasa faktual, bukan slogan keberanian | Pelapor tidak perlu diyakinkan dengan janji yang belum dibuktikan |
| Gerakan singkat dan terbatas | Scroll memperjelas peralihan ke panduan beranda. Kode pelacakan bergerak singkat setelah laporan diterima. Formulir tetap statis dan pengaturan kurangi gerakan dihormati. |

Motif produk adalah catatan kasus: lab, pihak terkait, kronologi, status, lalu tindakan. Struktur ini berulang dalam formulir, pelacakan, dan portal petugas. Tidak menggunakan ilustrasi baru, foto orang, testimoni, atau klaim keamanan.

## Batas desain statis

SVG adalah spesifikasi tampilan, bukan kontrol yang bisa diklik. Interaksi aplikasi, navigasi keyboard, autentikasi, dan pembatasan kasus harus diuji pada implementasi terpisah. Galeri HTML hanya untuk membuka dan mengunduh artboard. Data kasus selalu berlabel simulasi; angka ringkasan fiktif tidak ditampilkan.
