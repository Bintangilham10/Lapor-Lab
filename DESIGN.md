# Arah desain LaporLab

Sumber: konsep pengguna dan alur di README, arah visual awal `docs/ui-ux.md`, izin revisi pada 6 Desember 2026, dan redesain antarmuka pada 8 Desember 2026 dengan proses unslop karya Damir Sokolovsky (CC BY 4.0). Ini arah kerja untuk purwarupa, belum identitas resmi laboratorium atau kampus.

## Arah

| | |
| --- | --- |
| Produk | Kanal pelaporan suap kehadiran dan nilai untuk praktikan dan asisten Lab Teknik Komputer, beserta portal penanganan bagi petugas |
| Karakter | Tenang, teliti, melindungi |
| Dunia | Meja kerja lab selepas praktikum: papan klip absensi, PCB hijau, osiloskop di latar |
| Momen | Adegan hero dengan pratinjau kartu perkembangan laporan yang naik dari tepi bawah, dan tanda terima dengan kode pelacakan dalam grup huruf mono |
| Ciri khas | Status ditampilkan sebagai jalur sirkuit dengan pad solder: Diterima, Diverifikasi, Ditindaklanjuti, lalu Selesai atau Ditutup |

Ciri khas hanya muncul di tempat status dibaca: pelacakan pelapor, detail kasus petugas, langkah formulir, dan alur Cara kerja di beranda.

## Token

| Bagian | Nilai |
| --- | --- |
| Latar dan permukaan | `#f6f6f3` latar, `#ffffff` permukaan, `#efefeb` naik, `#f2f2ee` cekung |
| Garis | Teks gelap dengan opasitas 9% untuk pemisah, 16% untuk batas yang perlu terlihat, `#8d928e` untuk input |
| Teks | `#171a18` utama, `#4e5450` sekunder, `#6b706c` redup |
| Aksen | Hijau solder-mask `#17624f`, hover `#114f40`, tinta `#134c3e`, latar lembut `#e6efea` |
| Status | Biru redup untuk Diverifikasi, kuning tanah untuk Perlu informasi, hijau untuk Ditindaklanjuti dan Selesai, abu untuk Ditutup; setiap status tetap berlabel teks |
| Huruf | IBM Plex Sans untuk antarmuka, IBM Plex Mono untuk kode, ID, waktu, dan ukuran berkas; bobot 400, 500, dan 600 |
| Jarak | Kelipatan 4 px; langkah 2 px hanya untuk penyesuaian di dalam kontrol kecil |
| Radius | 6, 10, 16, dan 20 px; radius dalam sama dengan radius luar dikurangi jarak di antaranya |
| Gerak | Satu kurva `cubic-bezier(0.22, 1, 0.36, 1)`; 150 ms untuk hover, 200 ms untuk menu dan dialog, 440 ms untuk kemunculan halaman |

## Keputusan dan alasan

| Keputusan | Alasan |
| --- | --- |
| Satu aksen hijau, permukaan netral | Hijau menandai tindakan utama, pilihan aktif, dan tahap yang sudah dilalui. Permukaan tetap netral karena petugas membaca kasus dalam waktu lama |
| IBM Plex disajikan dari server sendiri | Karakternya teknis dan cocok dengan lab. Font tidak diambil dari layanan pihak ketiga agar alamat IP pelapor tidak ikut terkirim |
| Ikon Lucide, garis 1,5, ukuran 16 atau 18 px | Satu set ikon dengan warna mengikuti teks, tanpa emoji |
| Gambar hero meja praktikum tanpa orang | Menunjukkan tempat kejadian yang dilaporkan tanpa menampilkan atau menuduh siapa pun |
| Pratinjau di hero berlabel "Contoh tampilan" | Pengunjung melihat produk yang sebenarnya, dan data contoh tidak dikira laporan asli |
| Kode pelacakan dalam grup empat karakter | Kode 32 karakter lebih mudah dibaca, dicatat, dan dicocokkan; pelacakan menerima kode dengan spasi atau tanda hubung |
| Beranda menampilkan tugas lapor dan lacak | Pengguna datang untuk menyampaikan kejadian atau melihat penanganan, bukan membaca promosi |
| Portal berpusat pada antrean kasus | Petugas membutuhkan tindakan berikutnya, bukan angka statistik contoh |
| Kartu hanya untuk laporan atau kelompok isian | Batas kartu menyatukan satu objek yang memang perlu diperiksa bersama |
| Teks status tetap ada selain warna | Status harus terbaca tanpa membedakan warna |
| Tombol dan kontrol setidaknya 44 px pada mobile | Tindakan tidak menjadi teks kecil yang sulit disentuh |
| Bahasa faktual, tanpa tanda seru dan slogan | Pelapor tidak perlu diyakinkan dengan janji yang belum dibuktikan |
| Gerak singkat dan sekali jalan | Halaman muncul sekali saat dibuka, jalur status tergambar sampai tahap terakhir, alur Cara kerja tergambar saat discroll, dan kode pelacakan muncul per grup. Tidak ada gerak berulang selain penanda memuat. Pengaturan kurangi gerakan menghentikan semuanya |

Tidak menggunakan foto orang, testimoni, logo kampus, atau klaim keamanan. Data contoh selalu berlabel simulasi.

## Desain statis lama

Artboard SVG di `docs/design/` adalah rancangan awal sebelum redesain dan tidak lagi mencerminkan tampilan aplikasi. Alur dan isinya tetap menjadi acuan, tetapi warna, huruf, dan tata letak mengikuti dokumen ini serta `frontend/assets/css/style.css`. SVG adalah spesifikasi tampilan, bukan kontrol yang bisa diklik.
