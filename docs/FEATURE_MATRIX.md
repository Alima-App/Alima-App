# Feature Matrix — Alima App

Status per 29 November 2026. Status "Tercatat selesai" mengikuti dokumen pengembangan 22 November 2026. Status "Ada di kode, belum diuji" berasal dari pembacaan langsung kode branch `realese`, bukan dari uji di browser atau Supabase.

| Area | Fitur | Dosen | Mahasiswa | Status |
|---|---|---:|---:|---|
| Auth | Registrasi/login/logout | Ya | Ya | Tercatat selesai |
| Auth | Pendaftaran selalu menjadi mahasiswa (peran tidak dikirim dari klien) | — | Ya | Ada di kode dan migrasi; belum diuji |
| Auth | Pemberian peran dosen oleh administrator (SQL Editor) | Ya | — | Prosedur didokumentasikan; belum diuji |
| Profil | Pembuatan profil otomatis | — | — | Tercatat selesai |
| Profil | Cache profil kedaluwarsa 10 menit | — | — | Ada di kode, belum diuji |
| Dashboard | Dashboard sesuai peran (identitas dan tautan modul) | Ya | Ya | Ada di kode, belum diuji |
| Kelas | Membuat/menghapus kelas | Ya | — | Tercatat selesai; perbaikan refresh dan kode kelas ada di kode, belum diuji |
| Kelas | Bergabung dengan kode (RPC) | — | Ya | Tercatat selesai |
| Kelas | Melihat/mengeluarkan anggota | Ya | — | Tercatat selesai; output di-escape, belum diuji |
| Materi | Upload teks/link/PDF/MP3 | Ya | — | Tercatat selesai; validasi URL dan file ada di kode, belum diuji |
| Materi | Melihat dan mengunduh materi | — | Ya | Tercatat selesai |
| Keamanan | Escape output (anti-XSS) dan validasi URL | — | — | Ada di kode, belum diuji |
| Keamanan | Kunci jawaban terpisah di `soal_kunci` | — | — | Migrasi tersedia; status di Supabase perlu diverifikasi |
| Keamanan | Jawaban terkunci setelah `batas_waktu` atau setelah dinilai | — | — | Migrasi 20261126 tersedia; **belum dijalankan** (perlu diverifikasi) |
| Keamanan | Validasi nilai 0–100 dan pembatasan Storage | — | — | Migrasi 20261126 tersedia; **belum dijalankan** (perlu diverifikasi) |
| Koneksi | Halaman login/daftar dari teks lokal, tanpa memuat Supabase | Ya | Ya | Ada di kode dan uji otomatis; belum diuji di browser |
| Koneksi | Data terakhir sesi tab saat offline (kelas, materi), mode baca saja | Ya | Ya | Ada di kode dan uji otomatis; belum diuji di browser |
| Koneksi | Placeholder untuk data sensitif (anggota, file) saat koneksi bermasalah | Ya | Ya | Ada di kode dan uji otomatis; belum diuji di browser |
| Tugas | Membuat tugas dan deadline | Ya | — | Belum |
| Soal | Membuat soal PG dan esai | Ya | — | Belum |
| Tugas | Mengerjakan dan mengirim | — | Ya | Belum |
| Nilai | Hitung otomatis PG via RPC | — | — | RPC tersedia di migrasi; integrasi fitur belum |
| Nilai | Koreksi esai | Ya | — | Belum |
| Nilai | Rekap nilai kelas | Ya | — | Belum |
| Nilai | Melihat nilai sendiri | — | Ya | Belum |
| Kelompok | Antarmuka kelompok | Ya | Ya | Belum (tabel dan policy tersedia) |
| Ekspor | Ekspor CSV | Ya | — | Belum |
| QA | Uji RLS lintas akun | — | — | Belum |
| QA | Responsif dan penanganan error | — | — | Belum selesai menyeluruh |
| Storage | Migrasi Cloudflare R2 | — | — | Opsional |

## Definisi status

- **Tercatat selesai**: dinyatakan berjalan dalam dokumen sumber.
- **Ada di kode, belum diuji**: terlihat pada kode atau migrasi di repository, tetapi belum dijalankan atau diuji.
- **Belum**: belum dikerjakan.
- **Opsional**: tidak termasuk tahap wajib saat ini.
- **Perlu verifikasi**: perlu pemeriksaan langsung (mis. di Supabase) sebelum klaim rilis.
