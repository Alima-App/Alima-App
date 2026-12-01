# Alima App

**Learning Management System (LMS) berbasis web untuk perkuliahan bahasa Arab.**

Alima App dibangun menggunakan HTML, CSS, dan JavaScript ES Modules tanpa framework maupun build tool. Aplikasi menggunakan Supabase untuk autentikasi, PostgreSQL, Row Level Security (RLS), serta penyimpanan file privat.

- Repository: https://github.com/alima-app/Alima-App
- Branch ini (`realese`): versi **live (produksi)**. Seluruh data dan autentikasi memakai Supabase. Tidak ada mode demo, data dummy, atau pemilih mode di branch ini.
- Dokumentasi master: folder `docs/`

> Branch `main` dapat masih berisi versi demo. Keputusan pemisahan ini dicatat di [`docs/adr/0002-live-only-release-branch.md`](docs/adr/0002-live-only-release-branch.md).

## Status singkat

Tahap 0–4 tercatat selesai: persiapan, autentikasi/peran, tabel dan RLS, kelas/kelompok, serta materi. Tahap 5–7 belum selesai. Tahap 8 (Cloudflare R2) bersifat opsional.

Persentase penyelesaian tahap wajib 0–7: **5 dari 8 tahap (62,5%)**, berdasarkan dokumentasi pengembangan. Angka ini bukan hasil audit repository secara langsung.

Perbaikan bug dan keamanan dari audit 26 November 2026 sudah ada di kode branch ini (lihat [`docs/BUG_AUDIT_2026-11-26.md`](docs/BUG_AUDIT_2026-11-26.md)), tetapi **belum diuji end-to-end** dan **migrasi SQL-nya harus dijalankan manual** di Supabase.

## Cara kerja mode live

Jalur aplikasi: `index.html` → `js/router.js` → `js/auth.js` → `js/providers/supabase-auth.js` → halaman (`js/pages/*`). Halaman mengambil data lewat `js/data.js`; pustaka Supabase dimuat malas.

- Konfigurasi ada di `js/deployment-config.js`: URL project Supabase dan **publishable/anon key**.
- Jika URL atau key kosong, aplikasi berhenti dengan pesan error (gagal tertutup).
- Tidak ada data dummy. Halaman login dan daftar tampil dari teks lokal (`js/teks.js`) tanpa memuat apa pun dari Supabase. Saat internet atau Supabase bermasalah, pengguna yang sudah login hanya melihat **data terakhir dari sesi tab mereka sendiri** (mode baca saja); data sensitif diganti placeholder. Penjelasan lengkap: [`docs/FALLBACK_DAN_KONEKSI.md`](docs/FALLBACK_DAN_KONEKSI.md).
- Hanya publishable/anon key yang boleh ada di frontend. Jangan pernah memasukkan service-role atau secret key.
- Keamanan data bertumpu pada RLS di Supabase, bukan pada penyembunyian kode frontend.

## Akun dan peran

- Pendaftaran publik **selalu menghasilkan akun mahasiswa**. Peran tidak dapat dipilih dari browser.
- Akun dosen dibuat oleh administrator: pengguna mendaftar seperti biasa, lalu peran diubah di Supabase SQL Editor (lihat [`docs/DEPLOYMENT_ENVIRONMENTS.md`](docs/DEPLOYMENT_ENVIRONMENTS.md)).
- Halaman tugas, nilai, dan kelompok belum tersedia; menu terkait menampilkan "Segera hadir".

## Mulai membaca

1. [`docs/PROJECT_SPEC.md`](docs/PROJECT_SPEC.md) — ruang lingkup dan kebutuhan produk.
2. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — arsitektur dan alur aplikasi.
3. [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md) — struktur data yang tercatat.
4. [`docs/SECURITY.md`](docs/SECURITY.md) — prinsip keamanan wajib.
5. [`docs/FEATURE_MATRIX.md`](docs/FEATURE_MATRIX.md) — status fitur.
6. [`docs/ROADMAP.md`](docs/ROADMAP.md) — tahapan berikutnya.
7. [`docs/AI_CONTEXT.md`](docs/AI_CONTEXT.md) — konteks wajib untuk AI/developer berikutnya.
8. [`docs/DEPLOYMENT_ENVIRONMENTS.md`](docs/DEPLOYMENT_ENVIRONMENTS.md) — cara menjalankan dan merilis versi live.
9. [`docs/GO_LIVE_CHECKLIST.md`](docs/GO_LIVE_CHECKLIST.md) — daftar periksa sebelum dan sesudah rilis.
10. [`docs/BUG_AUDIT_2026-11-26.md`](docs/BUG_AUDIT_2026-11-26.md) — temuan audit dan perbaikannya.
11. [`docs/FALLBACK_DAN_KONEKSI.md`](docs/FALLBACK_DAN_KONEKSI.md) — perilaku saat internet atau Supabase bermasalah.

## Aturan perubahan

- Jangan mengubah stack atau keputusan arsitektur tanpa alasan dan catatan ADR.
- Jangan menganggap fitur berstatus selesai hanya karena tercantum dalam rencana atau sudah ada di kode; fitur dianggap selesai setelah diuji.
- Perubahan skema database harus disertai file migrasi di `supabase/migrations/` dan pembaruan `DATABASE_SCHEMA.md`.
- Perubahan kebijakan akses harus disertai pembaruan `SECURITY.md`.
- Jangan pernah memasukkan Supabase secret/service-role key ke frontend atau repository.
- Setiap data dari database atau pengguna yang dimasukkan ke `innerHTML` wajib melewati `escapeHtml()` di `js/utils.js`; URL eksternal wajib melewati `safeHttpUrl()`.
- Semua akses data ke Supabase dari halaman wajib lewat `js/data.js`; teks antarmuka baru ditaruh di `js/teks.js`.
- Data baru yang akan di-cache untuk fallback wajib diklasifikasikan sensitif atau tidak. Data sensitif (nilai, jawaban, kunci, data orang lain, signed URL) tidak boleh disimpan.
- Uji RLS menggunakan akun dan peran yang berbeda sebelum rilis.
- File migrasi SQL tidak berlaku sampai dijalankan manual di Supabase (setelah backup).

## Sumber dan batas verifikasi

Dokumen ini disusun dari isi branch `realese` per 29 November 2026 dan dokumen pengembangan sebelumnya (22 November 2026). Yang sudah diperiksa langsung: struktur file, isi kode jalur live, dan lima migrasi ditambah satu migrasi hardening di repository. Logika fallback diuji otomatis dengan klien Supabase palsu (`tests/`), bukan dengan Supabase aktual. Yang **belum** diperiksa: project Supabase aktual (policy, bucket, data), konfigurasi hosting, dan perilaku aplikasi di browser. Detail yang belum terverifikasi ditandai **perlu diverifikasi**.
