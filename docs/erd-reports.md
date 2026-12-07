# ERD laporan LaporLab

Skema awal mencakup pengiriman laporan, bukti, dan pelacakan status dalam satu konteks laboratorium. Formulir tidak memerlukan pilihan lab. API, akun petugas, dan pengaturan akses akan ditambahkan pada tahap berikutnya.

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

Diagram menunjukkan kardinalitas yang ditegakkan oleh FK. **API akan mewajibkan minimal satu terlapor dan satu gambar** sebelum menerima laporan. API harus menyimpan laporan, terlapor, dan metadata lampiran dalam satu transaksi. Penulisan berkas privat membutuhkan penanganan terpisah agar kegagalan tidak meninggalkan metadata tanpa gambar atau berkas tanpa laporan.

Database menyimpan digest SHA-256 32 byte yang unik pada `tracking_code_hash`. Saat API tersedia, backend akan menghasilkan kode acak dengan generator kriptografis, menyimpan digest dari bentuk kode yang konsisten, dan memberikan kode tanpa awalan kepada pelapor. UUID laporan dan UUID penyimpanan tidak berfungsi sebagai izin akses. Validasi isi gambar dan otorisasi unduhan menjadi tanggung jawab backend.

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

```powershell
npm run db:up
npm run db:migrate
```

Gunakan PostgreSQL lokal dari `.env`. Perintah migrasi dapat dijalankan ulang. Untuk mengubah skema yang sudah diterapkan, tambahkan file migrasi bernomor berikutnya. [Migrasi awal](../database/migrations/001_reports.sql)
