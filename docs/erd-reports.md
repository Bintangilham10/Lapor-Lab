# ERD laporan LaporLab

Skema mencakup pengiriman laporan, bukti, dan pelacakan status dalam satu konteks laboratorium. Formulir tidak memerlukan pilihan lab. Akun petugas dan pengaturan akses petugas akan ditambahkan pada tahap berikutnya.

```mermaid
erDiagram
    REPORTS ||--o{ REPORT_PARTIES : menyebut
    REPORTS ||--o{ REPORT_ATTACHMENTS : melampirkan
    REPORTS ||--|{ REPORT_STATUS_HISTORY : mencatat

    REPORTS {
        uuid id PK
        bytea tracking_code_hash UK
        reporter_kind reporter_kind
        varchar reporter_name
        varchar reporter_class
        varchar reporter_assistant_code
        date incident_date
        boolean incident_date_is_estimate
        varchar incident_context
        report_category category
        varchar chronology
        varchar evidence_description
        timestamptz confirmed_at
        timestamptz created_at
        report_status status
        varchar closure_summary
    }

    REPORT_PARTIES {
        uuid id PK
        uuid report_id FK
        integer position
        reporter_kind kind
        varchar identification
        boolean identity_unknown
    }

    REPORT_ATTACHMENTS {
        uuid id PK
        uuid report_id FK
        uuid storage_key UK
        varchar original_filename
        text media_type
        bigint size_bytes
        timestamptz created_at
    }

    REPORT_STATUS_HISTORY {
        bigint id PK
        uuid report_id FK
        report_status previous_status
        report_status status
        timestamptz changed_at
    }
```

| Tabel | Aturan utama |
| --- | --- |
| `reports` | Identitas boleh kosong. Asisten bisa memberi kode asisten dan praktikan bisa memberi kelas. Laporan baru berstatus `received` secara default. Penutupan membutuhkan ringkasan yang dapat dibaca pelapor. |
| `report_parties` | Setiap terlapor terkait satu laporan. Jenisnya asisten atau praktikan. Urutan unik dalam satu laporan. Jika identitas belum diketahui, `identification` diisi keterangan pengenal. |
| `report_attachments` | Setiap gambar memiliki UUID penyimpanan privat, nama asli, tipe media, dan ukuran positif. Tipe yang diterima JPEG, PNG, atau WebP. |
| `report_status_history` | PostgreSQL mencatat status awal dan setiap perubahan status dalam transaksi yang sama. Urutkan berdasarkan `id` saat membangun linimasa per laporan. |

Diagram menunjukkan kardinalitas yang ditegakkan oleh FK. **API mewajibkan minimal satu terlapor dan satu gambar** sebelum menerima laporan. API menyimpan laporan, terlapor, dan metadata lampiran dalam satu transaksi. Gambar ditulis sebelum commit, dan kegagalan sebelum commit memicu pembersihan berkas yang sudah ditulis. Jika koneksi putus saat commit, berkas dipertahankan untuk menghindari kehilangan bukti dari transaksi yang mungkin sudah berhasil.

Database menyimpan digest SHA-256 32 byte yang unik pada `tracking_code_hash`. Backend menurunkan kode tanpa awalan dari kunci acak browser dan isi laporan sehingga kiriman ulang yang sama menghasilkan kode yang sama. Jenis gambar diperiksa dari batas berkas dan header biner. Untuk mengunduh lampiran, backend memeriksa hubungan ID lampiran dengan hash kode laporan.

| Nilai status | Label di frontend |
| --- | --- |
| `received` | Diterima |
| `under_review` | Diverifikasi |
| `needs_information` | Perlu informasi |
| `in_progress` | Ditindaklanjuti |
| `resolved` | Selesai |
| `closed_without_action` | Ditutup tanpa tindak lanjut |

Aturan siapa yang boleh mengubah status dan perpindahan status yang diizinkan akan diterapkan pada API petugas. Tabel `schema_migrations` mencatat versi dan checksum migrasi.

## Migrasi lokal

Migrasi `004_report_clarifications.sql` menambahkan `report_messages` untuk permintaan dan jawaban, serta `report_internal_notes` untuk catatan petugas. `report_messages.reply_to_id` menghubungkan satu jawaban dengan satu permintaan pada laporan yang sama. `report_attachments.message_id` menghubungkan gambar tambahan dengan jawaban. Permintaan menyimpan status yang harus dipulihkan setelah ada jawaban.

```powershell
npm run db:up
npm run db:migrate
```

Gunakan PostgreSQL lokal dari `.env`. Perintah migrasi dapat dijalankan ulang. Untuk mengubah skema yang sudah diterapkan, tambahkan file migrasi bernomor berikutnya. [Migrasi awal](../database/migrations/001_reports.sql)
