# Pemeriksaan desain LaporLab

6 Desember 2026 · Anti-slop mode During · Cakupan draft SVG dan galeri lokal.

| Temuan | Revisi |
| --- | --- |
| R-05, R-14, R-16. Judul promosi dan tiga kartu seragam mengaburkan tugas utama. | Beranda mendahulukan pelaporan dan pelacakan, lalu menjelaskan informasi yang perlu disiapkan. |
| R-17, R-38. Angka ringkasan simulasi mengambil perhatian dari kasus yang perlu ditangani. | Dashboard mengutamakan daftar kasus dan tindakan petugas. Contoh kasus tetap berlabel simulasi. |
| R-24. Beberapa menu belum memiliki layar tujuan. | Menu Tentang SAKSI, Tugas saya, dan Arsip tidak tampil pada mockup navigasi. |
| R-03, R-25. Aksi mobile kurang terlihat dan batas kontrol terlalu pucat. | Aksi utama memiliki tombol 48 px. Batas input dan tombol sekunder memakai warna yang lebih gelap. |
| R-27. Alur mobile dan keadaan selain berhasil belum lengkap. | Draft memperlihatkan seluruh langkah pelaporan mobile serta contoh keadaan kosong, memuat, gagal, dan klarifikasi. |

Pemeriksaan browser pada iterasi sebelum perubahan kontras batas pilihan terakhir tidak menemukan teks bertabrakan, teks keluar dari bingkai, atau pasangan warna teks yang gagal dalam pengukuran otomatis. Galeri pada iterasi itu tidak menunjukkan luapan horizontal pada lebar 320, 390, 768, 1024, dan 1440 px. Paket terbaru berisi 30 SVG yang lolos pemeriksaan XML dan cocok dengan isi ZIP.

Pemeriksaan browser akhir untuk fokus keyboard dan tautan galeri belum berjalan karena peninjauan otomatis menolak eksekusi setelah kredit workspace habis. Kontrol pada SVG merupakan rancangan statis. Interaksi formulir, fokus pada aplikasi, impor Figma, dan peralihan ukuran pada frontend masih perlu diuji saat tersedia. Status pemeriksaan akhir anti-slop belum lengkap.

## Pemeriksaan demo frontend

| Pemeriksaan | Hasil |
| --- | --- |
| Beranda pada 320, 390, 768, dan 1440 px | Lulus. Tidak ada luapan horizontal. |
| Menu ponsel | Lulus. Tombol membuka menu. Escape menutupnya dan mengembalikan fokus. |
| Formulir laporan pada 390 px | Lulus. Isian wajib mencegah lanjut. Dua pihak terlapor bisa ditambahkan. Pengiriman menghasilkan kode demo. |
| Portal petugas | Lulus. Admin memverifikasi dan mengalihkan kasus anggota Divisi Inti ke pembina. Pembina menutup kasus dengan mencatat hasil. |
| Pelacakan | Lulus. Kode salah menampilkan pesan. Kode yang benar menampilkan hasil penutupan. Laporan contoh dapat menerima jawaban klarifikasi. |
| Server dan aset | Lulus. Halaman, JavaScript, dan CSS dikirim. Tes server memastikan direktori privat tidak terekspos. |

Pemeriksaan tersebut mencakup jalur inti demo. Kontras terukur untuk semua keadaan aplikasi, pengoperasian seluruh kontrol dengan keyboard, dan unggahan berkas produksi masih di luar hasil pemeriksaan.
