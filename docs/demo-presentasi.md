# Demo presentasi LaporLab

Gunakan data fiktif untuk memperagakan pelaporan integritas praktikum. Demo memakai satu laboratorium dengan formulir pelapor dan portal petugas.

## Siapkan aplikasi

Jalankan perintah dari direktori proyek. Untuk instalasi baru, jalankan langkah di bagian [Menjalankan proyek](../README.md#menjalankan-proyek) dan buat akun `admin`, `inti`, dan `pembina`. Akun yang sudah ada bisa langsung dipakai dengan password masing-masing.

```powershell
npm run staff:alias -- inti AST-03
```

Biarkan server berjalan. Buka terminal PowerShell kedua untuk mengisi tiga laporan fiktif.

```powershell
npm run demo:seed -- http://127.0.0.1:3000
```

Jika server memakai port lain, ganti alamat pada perintah dan pengaturan Postman. ID dan kode pelacakan tersimpan di `.tools/laporan-presentasi-lokal.json`. Di komputer ini, password akun sudah tersimpan di `.tools/akun-laporlab-lokal.txt`. Kedua file tersimpan lokal dan diabaikan Git. Perintah seed dapat diulang. Jika skenarionya sudah ditangani, buat laporan fiktif baru lewat formulir untuk mengulang tindakan dari awal.

## Urutan presentasi

1. Dari beranda, pilih **Buat laporan**. Pilih **Praktikan**, kosongkan nama dan kelas untuk memperagakan laporan anonim, lalu isi tanggal, lokasi, kategori, kronologi, serta identitas asisten dan praktikan fiktif. Unggah [bukti simulasi](../database/seeds/bukti-simulasi.png), kirim, dan simpan kode 32 karakter. Untuk menghemat waktu, gunakan kasus A yang sudah dibuat oleh seed.
2. Masuk ke **Portal petugas** sebagai `admin`. Cari kasus A dengan mencocokkan delapan karakter awal ID laporan. Pilih **Mulai verifikasi**, tambahkan satu **Catatan internal**, lalu pilih **Minta klarifikasi** dan isi pertanyaan.
3. Buka **Lacak laporan**, masukkan kode kasus A, dan tunjukkan status **Perlu informasi**. Jawab pertanyaan dan tambahkan gambar fiktif. Status kembali menjadi **Diverifikasi**. Catatan internal tetap di portal petugas.
4. Kembali ke portal dan pilih **Tetapkan penanggung jawab** untuk akun `inti`. Keluar, masuk sebagai `inti`, buka kasus A, lalu pilih **Selesaikan penanganan** dan isi hasil. Buka pelacakan lagi untuk menunjukkan status **Selesai** dan hasil yang bisa dibaca pelapor.
5. Tunjukkan kasus B dengan `AST-03` sebagai terlapor. Masuk sebagai `pembina` untuk membukanya di **Laporan eskalasi**. Administrator Lab dan akun Divisi Inti yang terlibat tidak dapat membuka kasus itu.
6. Buka kasus C sebagai `admin`. Verifikasi, lalu pilih **Tutup administratif** dengan alasan seperti *Duplikat laporan simulasi*. Tunjukkan alasan dan status **Ditutup tanpa tindak lanjut** melalui pelacakan.

## Uji API di Postman untuk VS Code

Jalankan **Postman: Import** di Command Palette dan impor [koleksi LaporLab](postman/LaporLab.postman_collection.json) serta [environment lokal](postman/LaporLab-Lokal.postman_environment.json). Aktifkan environment **LaporLab Lokal (template)**, isi `baseUrl`, lalu jalankan request sesuai urutan demo. [Panduan impor Postman untuk VS Code](https://learning.postman.com/docs/developer/vs-code-extension/import-data/import-postman-data)

| Yang diuji | Langkah |
| --- | --- |
| Kirim dan lacak | Buka folder **01 \| Publik**. Pada request kirim, pilih `database/seeds/bukti-simulasi.png` di kolom `images` apabila file belum terpilih. Respons `201` menyimpan `trackingCode` untuk request pelacakan. Kode yang sudah ada dari hasil seed juga bisa dimasukkan langsung. |
| Kode salah dan isi gambar tidak valid | Jalankan request masing-masing. Kode berbentuk benar yang tidak terdaftar mendapat `404`. Untuk cek isi file, pilih `database/seeds/gambar-tidak-valid.png` pada request terkait dan cek `400`. |
| Login dan ganti peran | Isi `staffUsername` dan `staffPassword`, kirim request login, lalu cek sesi. Gunakan request logout sebelum berganti peran. Postman memakai cookie sesi dari server. |
| Tindakan petugas | Isi `reportId` dari kasus fiktif yang dipilih. Ambil `assigneeId` dari `assignees` pada respons detail, atau `escalationAssignees` untuk pengalihan. Jalankan tindakan satu per satu karena setiap tindakan mengubah status kasus. |
| Klarifikasi dan bukti tambahan | Setelah petugas membuat permintaan, lacak kasus untuk menyimpan `requestId`. Jalankan request jawaban. Untuk menyertakan bukti, tambahkan baris `images` dengan tipe **File** di bagian **Body**. Lacak lagi dan periksa perubahan status serta daftar lampiran. |

Jika respons menunjukkan `429`, tunggu sesuai header `Retry-After` sebelum mengulangi permintaan. Gunakan `npm run test:workflow` untuk mencoba batas percobaan tanpa memakai jatah server presentasi.

## Ulangi pengujian otomatis

```powershell
npm test
npm run test:workflow
```

Pengujian alur memerlukan PostgreSQL lokal serta izin membuat database sementara. Setelah selesai, perintah menghapus database sementara dan gambar yang dibuat selama pengujian. Akun dan laporan presentasi tetap tersimpan di database demo.

Untuk mengecek tampilan langsung, buka DevTools lalu aktifkan mode perangkat. Gunakan lebar 320 dan 390 px untuk menguji menu, langkah formulir, pelacakan, dan ketiga dashboard. Di dashboard, cek **Kembali ke antrean** dari detail laporan dan **Kembali ke beranda** dari antrean.
