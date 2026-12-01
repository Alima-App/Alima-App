# AI / Developer Context — Alima App

> Baca dokumen ini sebelum mengubah kode. Dokumen ini menetapkan konteks proyek dan batas asumsi.

## Identitas dan tujuan

Alima App adalah LMS web untuk perkuliahan bahasa Arab. Aplikasi memiliki dua peran: dosen dan mahasiswa. Jangan mencampur proyek ini dengan proyek aplikasi lain.

## Stack yang harus dipertahankan

- HTML, CSS, JavaScript ES Modules.
- Tanpa framework dan tanpa build tool (lihat ADR-0001).
- Hosting statis. Branch `realese` adalah versi **live**; hosting final (GitHub Pages atau BiznetGio) perlu dikonfirmasi, lihat `docs/DEPLOYMENT_ENVIRONMENTS.md`.
- Supabase PostgreSQL, Auth email/password, RLS, RPC, dan Storage.
- supabase-js versi 2.49.4 melalui CDN jsDelivr.
- Hash routing (`#/...`).

Jangan migrasikan stack secara sepihak. Perubahan stack membutuhkan ADR baru dan rencana migrasi.

## Arsitektur singkat

Browser memuat aset statis, lalu berkomunikasi langsung dengan Supabase memakai publishable key. Otorisasi data dilakukan di database melalui RLS dan RPC. File disimpan pada bucket privat `materi-files` dan diakses lewat signed URL berumur 300 detik. Branch ini **tidak memiliki mode demo**; jangan menambahkan fallback ke data dummy. Satu-satunya fallback yang sah adalah data terakhir dari sesi tab pengguna (ADR-0003) dengan data sensitif diganti placeholder.

## Struktur kode (branch `realese`)

```text
alima-app/
├── index.html
├── css/style.css
├── .github/workflows/ping.yml
├── supabase/migrations/        # SQL; berlaku hanya setelah dijalankan manual di Supabase
├── docs/
├── tests/                      # uji otomatis tanpa dependensi (node tests/*.test.mjs)
└── js/
    ├── auth.js                 # re-export dari providers/supabase-auth.js
    ├── router.js
    ├── utils.js                # escapeHtml, safeHttpUrl, buatKodeKelas, dll.
    ├── teks.js                 # teks tampilan lokal (halaman awal tanpa Supabase)
    ├── pengaturan.js           # sakelar fallbackSesi, kunci sesi auth, batas waktu
    ├── koneksi.js              # klasifikasi kegagalan, status koneksi, banner/placeholder
    ├── sesi-cache.js           # data terakhir per tab (sessionStorage)
    ├── data.js                 # satu-satunya jalur akses Supabase untuk halaman
    ├── deployment-config.js    # URL + publishable key
    ├── supabase.js             # re-export getSupabase (muat malas)
    ├── providers/
    │   ├── supabase-auth.js
    │   └── supabase-client.js
    └── pages/
        ├── login-production.js
        ├── dashboard-production.js
        ├── kelas.js
        └── materi.js
```

Setiap halaman dirender ke `#app`. Router memakai hash dan `hashchange`. File JavaScript adalah ES Module. Pastikan tidak ada file `supabase-client.js` ganda di folder `js/` (yang dipakai ada di `js/providers/`).

## Aturan keamanan yang tidak boleh dilanggar

1. Jangan pernah menaruh secret/service-role key di frontend, hosting, atau repository.
2. Publishable key boleh di frontend hanya dengan RLS yang benar dan sudah diuji.
3. Kunci jawaban disimpan di tabel `soal_kunci` dan tidak boleh dikirim ke mahasiswa.
4. Penilaian pilihan ganda harus lewat RPC server `hitung_nilai_pg`, bukan perhitungan di browser.
5. Bucket `materi-files` harus tetap privat.
6. Jangan memperluas akses Storage atau tabel hanya untuk mengatasi error tanpa memahami kebijakan RLS.
7. Jangan mengandalkan validasi JavaScript client-side untuk aturan keamanan, batas waktu, atau pencegahan manipulasi nilai.
8. Setiap data dari database atau pengguna yang masuk ke `innerHTML` **wajib** melewati `escapeHtml()`; nama profil dapat diubah mahasiswa dan tampil di halaman dosen.
9. URL eksternal wajib melewati `safeHttpUrl()` (hanya `http:`/`https:`) dan memakai `rel="noopener noreferrer"`.
10. Jangan memakai `Math.random()` untuk kode kelas; pakai `buatKodeKelas()`.
11. Alat pengembang (`debug-panel.html`, dan sejenisnya) tidak boleh ikut di-deploy ke live.
12. Halaman tidak memanggil Supabase langsung; semua lewat `js/data.js`. Aturan fallback hanya boleh ada di sana.
13. Fallback hanya untuk gangguan nyata (jaringan, timeout, 5xx/408/429). Jangan pernah memakainya untuk 401/403, galat validasi, atau hasil kosong karena RLS.
14. Jangan menyimpan data sensitif di cache sesi: nilai, jawaban, kunci jawaban, nama/email orang lain, signed URL. Cache selalu per pengguna dan dibuang saat logout.
15. Auth tidak pernah di-fallback: tidak ada login, peran, atau akun lokal. Penunjuk profil sesi hanya untuk tampilan.
16. Tidak ada data pengguna atau data contoh di repo; `js/teks.js` hanya berisi teks antarmuka.
17. Operasi tulis dinonaktifkan saat koneksi terbatas dan tidak diantre.

## Konvensi pengembangan

- Gunakan pola ES Module yang sudah ada.
- Tambahkan import dan route di `router.js` setiap kali halaman baru dibuat.
- Render halaman ke elemen `#app`.
- Tangkap error Supabase dan tampilkan pesan lewat pola `.error-msg` (dengan `escapeHtml`).
- Setelah aksi yang mengubah data, render ulang halaman secara langsung; mengubah `location.hash` ke nilai yang sama tidak memicu `hashchange`.
- Gunakan query yang kompatibel dengan RLS (kolom `soal` yang boleh dibaca dibatasi per kolom; jangan `select('*')` pada tabel dengan grant kolom).
- Pertahankan kelas CSS dan variabel desain yang sudah ada jika tidak ada alasan kuat untuk mengubahnya.

## Status pengerjaan

- Tahap 0–4: tercatat selesai.
- Tahap 5: tugas dan soal — belum.
- Tahap 6: nilai dan ekspor — belum.
- Tahap 7: pengujian dan perapian — belum (checklist ada di `docs/GO_LIVE_CHECKLIST.md`).
- Tahap 8: Cloudflare R2 — opsional.
- Perbaikan audit 26 November 2026 ada di kode, belum diuji; migrasi SQL-nya belum dijalankan (perlu diverifikasi).
- Fallback sesi dan placeholder (ADR-0003): ada di kode dan lulus uji otomatis dengan klien palsu; belum diuji di browser dan Supabase aktual.

## Prosedur sebelum mengedit

1. Clone/pull branch terbaru.
2. Periksa `js/deployment-config.js` dan `js/providers/supabase-client.js` tanpa membocorkan key ke chat/dokumen.
3. Periksa `router.js`, `auth.js`, dan halaman terkait.
4. Cocokkan skema aktual dengan `DATABASE_SCHEMA.md` dan migrasi.
5. Periksa RLS di Supabase SQL Editor.
6. Buat perubahan kecil dan terisolasi.
7. Uji dengan akun dosen, mahasiswa terdaftar, dan mahasiswa non-anggota.
8. Perbarui dokumentasi dan changelog.

## Larangan asumsi

- Jangan menganggap seluruh skema atau policy dalam dokumen telah diverifikasi ulang terhadap Supabase aktual.
- Jangan menganggap workflow ping menjamin proyek Supabase gratis tidak akan dijeda.
- Jangan mengubah fungsi RPC, trigger, atau policy berdasarkan tebakan.
- Jangan menyatakan fitur "sudah berjalan" hanya karena kodenya ada; sebutkan apakah sudah diuji.
- Jika kode aktual berbeda dari dokumen, laporkan perbedaannya dan minta keputusan sebelum mengubah arsitektur.

## Keputusan deployment terbaru

Branch `realese` khusus live tanpa kode demo (ADR-0002). Branch `main` dapat masih berisi demo, sehingga kedua jalur kode dapat berbeda; perbaikan pada file bersama (`router.js`, `kelas.js`, `materi.js`, dan lain-lain) perlu dibawa antar-branch secara manual. Status hosting dan workflow harus diperiksa langsung di GitHub sebelum menyatakan deployment aktif.

## Status peringatan keamanan autentikasi

Peringatan lama tentang form registrasi yang memilih peran `dosen` **sudah ditangani di kode**: form tidak lagi menampilkan atau mengirim peran, dan migrasi `20261122163000_secure_profile_registration.sql` membuat akun baru selalu bermode `mahasiswa` serta membatasi pembaruan profil dari client pada kolom `nama`. **Masih perlu diverifikasi di project Supabase aktual** bahwa migrasi tersebut sudah dijalankan dan trigger `handle_new_user()` berperilaku demikian; jangan mengklaim aman hanya berdasarkan UI.
