# Handover — Alima App

## Informasi proyek

- Repository: https://github.com/alima-app/Alima-App
- Branch live: `realese` (versi produksi, tanpa mode demo). Branch `main` dapat masih berisi demo.
- Supabase region yang tercatat: Southeast Asia — Singapore
- Akun repository dan Supabase tercatat berada di bawah akun email dosen, dan developer sebagai collaborator GitHub. **Perlu diverifikasi**, karena akun GitHub yang terlihat pada commit terbaru adalah `Alima-App`.

## Langkah memulai pekerjaan

1. Pastikan akses collaborator GitHub tersedia.
2. Clone repository dan checkout branch `realese`.
3. Periksa status commit dan file kerja.
4. Buka `js/deployment-config.js` dan `js/providers/supabase-client.js`; pastikan URL dan publishable key valid tanpa menyalin key ke chat/dokumen.
5. Periksa konfigurasi Supabase Auth, tabel, RLS, RPC, dan Storage melalui dashboard.
6. Cocokkan hasil dengan dokumen master (`DATABASE_SCHEMA.md`, `SECURITY.md`).
7. Buat backup sebelum perubahan database.
8. Jalankan migrasi SQL yang belum diterapkan (lihat `DEPLOYMENT_ENVIRONMENTS.md`), lalu `GO_LIVE_CHECKLIST.md`.
9. Kerjakan tahap 5 (tugas dan soal) setelah checklist lulus.

## File dan alat pendukung

- `.github/workflows/ping.yml`: ping Supabase tiap enam jam (butuh secrets `SUPABASE_URL` dan `SUPABASE_KEY` berisi publishable/anon key).
- `supabase/migrations/`: SQL untuk database. File hanya berlaku setelah dijalankan manual.
- `docs/BUG_AUDIT_2026-11-26.md`: temuan audit dan perbaikannya.
- Alat pengembang `debug-panel.html`, `performance-panel.html`, dan data dummy (`dummy-data.js`, `alima-dummy-data.sql`) **tidak lagi ada di branch live**. Jangan menambahkannya kembali ke artefak yang di-deploy.

Pastikan file pendukung tidak berisi rahasia dan jangan mengunggah data dummy yang menyerupai data pribadi nyata.

## Batasan paket gratis yang tercatat dalam sumber

- Database 500 MB.
- Storage 1 GB.
- Egress 5 GB/bulan.
- Tidak ada backup otomatis pada paket gratis.
- Proyek dapat dijeda setelah periode tidak aktif; ping berkala tidak boleh dianggap sebagai jaminan pencegahan pause.

Kuota dan kebijakan layanan dapat berubah; verifikasi di dashboard/dokumentasi resmi sebelum mengambil keputusan kapasitas.

## Informasi yang jangan dikirim dalam handover publik

- Supabase secret/service-role key.
- Token akses, password, recovery code.
- Dump database berisi data pribadi.
- Signed URL aktif yang memberi akses file.

## Setup deployment live

1. Tentukan hosting: GitHub Pages (sumber branch `realese`) atau BiznetGio. Detail di `DEPLOYMENT_ENVIRONMENTS.md`.
2. Isi Site URL dan Redirect URLs di Supabase Auth dengan alamat situs live.
3. Buat akun dosen pertama lewat SQL Editor (peran `dosen`), karena pendaftaran publik selalu menghasilkan mahasiswa.
4. Pastikan tidak ada akun contoh (`@alima.test`) di project produksi.
5. Jika memilih BiznetGio, buat workflow deploy dan secrets-nya; workflow ini belum ada.

## Catatan status implementasi

Dashboard produksi hanya menampilkan identitas akun dan tautan ke modul kelas/materi. Dashboard statistik, tugas, nilai, dan kelompok belum tersedia dan tidak boleh diklaim selesai. Perbaikan audit 26 November 2026 sudah ada di kode tetapi belum diuji end-to-end, dan migrasi hardening belum terverifikasi dijalankan di Supabase.
