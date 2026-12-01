# Go-Live Checklist — Alima App

Dokumen ini menggabungkan daftar uji dari `DEPLOYMENT_ENVIRONMENTS.md`, `SECURITY.md`, `BUG_AUDIT_2026-11-26.md`, `INTEGRATION_REVIEW_2026-11-28.md`, dan Tahap 7 di `ROADMAP.md`. Centang hanya setelah benar-benar diuji, dan catat tanggal serta penguji di bagian bawah.

Gunakan minimal tiga akun uji: **dosen**, **mahasiswa terdaftar di kelas**, dan **mahasiswa bukan anggota**. Akun uji dibuat di project produksi lewat pendaftaran biasa dan dihapus setelah selesai.

## A. Persiapan database dan Supabase

- [ ] Backup database sudah dibuat dan disimpan aman (bukan di repository publik).
- [ ] Skema, grant, policy, dan bucket aktual sudah dibandingkan dengan migrasi sebelum menjalankan `20261126090000_harden_answers_grading_storage.sql`.
- [ ] Migrasi dijalankan; pesan `NOTICE` dibaca (duplikat kode kelas, `insert_dummy_profile`).
- [ ] Pembaruan bucket `materi-files` memengaruhi tepat satu baris; bucket privat, 50 MB, MIME `application/pdf` dan `audio/mpeg`.
- [ ] Supabase Auth: Site URL dan Redirect URLs berisi alamat situs live.
- [ ] Akun dosen dibuat lewat SQL Editor (peran `dosen`).
- [ ] Tidak ada akun contoh `@alima.test` di project produksi.
- [ ] RLS aktif di semua tabel.

## B. Kebersihan repository dan deployment

- [ ] `js/deployment-config.js` hanya berisi publishable/anon key; tidak ada service-role/secret key di repository, bundle, atau log.
- [ ] Tidak ada `dummy-data.js`, provider demo, halaman demo, `debug-panel.html`, atau `performance-panel.html` di artefak yang di-deploy.
- [ ] Hanya ada satu `supabase-client.js` yang dipakai (`js/providers/supabase-client.js`); salinan di `js/` dihapus.
- [ ] Sumber hosting menunjuk ke branch live.
- [ ] Konfigurasi kosong sementara: aplikasi berhenti dengan pesan error, bukan menampilkan data lain.
- [ ] Secrets `ping.yml` berisi publishable/anon key.

## C. Uji fungsi dasar

- [ ] Halaman pertama adalah login produksi (tab Masuk/Daftar); konsol browser tanpa error impor.
- [ ] Daftar akun baru: muncul di Supabase Auth dan `profiles` dengan peran mahasiswa; form tidak menawarkan peran dosen.
- [ ] Dosen: buat kelas, kode kelas tepat 6 karakter, daftar langsung diperbarui tanpa reload.
- [ ] Buat 20 kelas berturut-turut: semua kode unik.
- [ ] Mahasiswa: gabung dengan kode; daftar langsung diperbarui; tanggal "Bergabung" benar.
- [ ] Dosen: lihat anggota dan keluarkan anggota.
- [ ] Dosen: buat materi teks, tautan, PDF, dan MP3; mahasiswa dapat melihat dan membukanya.
- [ ] Hapus materi PDF dan hapus kelas yang punya PDF: file hilang dari Storage.
- [ ] Klik cepat antar menu: halaman yang terakhir dipilih yang tampil.

## D. Uji keamanan frontend

- [ ] Ubah nama profil mahasiswa menjadi `<img src=x onerror=alert(1)>`; buka daftar anggota sebagai dosen: tampil sebagai teks, tanpa alert.
- [ ] Judul materi, isi teks, dan nama kelas berisi tag HTML tampil sebagai teks.
- [ ] Tautan materi `javascript:alert(1)` ditolak saat simpan.
- [ ] Tautan eksternal membuka tab baru dengan `rel="noopener noreferrer"`.

## E. Uji RLS lintas akun (dari `SECURITY.md`)

- [ ] Mahasiswa A tidak dapat membaca kelas mahasiswa B yang tidak diikutinya.
- [ ] Dosen A tidak dapat mengubah kelas milik dosen B.
- [ ] Mahasiswa tidak dapat membaca kunci jawaban (`soal_kunci`); periksa response di tab Network.
- [ ] Mahasiswa tidak dapat mengubah nilai sendiri.
- [ ] Pengguna tidak dapat mengirim jawaban atas nama pengguna lain.
- [ ] Pengiriman jawaban ganda ditolak di database.
- [ ] Jawaban setelah `batas_waktu` ditolak; jawaban yang sudah bernilai tidak dapat diubah.
- [ ] `berikan_nilai_jawaban(id, 150)` ditolak.
- [ ] Dosen tidak dapat menambah mahasiswa non-anggota ke kelompok.
- [ ] RPC `insert_dummy_profile` (bila ada) tidak dapat dipanggil dari client.
- [ ] RPC tidak dapat dipakai memanipulasi nilai pengguna lain.

## F. Uji Storage dan file

- [ ] File materi privat tidak dapat dibuka tanpa login atau tanpa keanggotaan kelas.
- [ ] Unggah `.exe` yang diganti nama menjadi `.pdf` ditolak oleh bucket (MIME).
- [ ] File lebih dari 50 MB ditolak.
- [ ] PDF dan MP3 terbuka dari ponsel tanpa diblokir popup blocker.
- [ ] Tidak ada policy Storage yang memberi akses publik tanpa disengaja; role `anon` diblokir pada bucket.

## G. Perangkat dan kapasitas

- [ ] Tampilan diuji di ponsel dan desktop.
- [ ] Uji akses bersamaan dan pantau kuota Supabase (target awal sekitar 500 mahasiswa).
- [ ] Prosedur backup dan restore tertulis dan pernah dicoba.

## H. Koneksi terbatas dan fallback sesi (ADR-0003)

- [ ] `node tests/fallback.test.mjs` dan `node tests/auth-offline.test.mjs` lulus.
- [ ] Belum login dan internet/CDN diblokir: halaman login dan daftar tetap tampil; menekan tombol menampilkan pesan koneksi yang ramah.
- [ ] Sudah login, DevTools Network *Offline*, tekan "Coba lagi": banner dengan jam data tampil, data terakhir tetap terbaca, tombol buat/hapus/gabung/unggah nonaktif.
- [ ] Offline: "Lihat Anggota" menampilkan placeholder; tombol file materi menampilkan "Perlu koneksi".
- [ ] Kembali online lalu "Coba lagi": banner hilang dan tombol aktif kembali.
- [ ] Halaman yang belum pernah dibuka saat offline menampilkan kerangka kosong, bukan data.
- [ ] Respons 403 (akun tanpa hak) tampil sebagai error, bukan data dari cache.
- [ ] Logout: `sessionStorage` tidak memuat kunci berawalan `alima:sesi:`; login akun lain tidak menampilkan data akun sebelumnya.
- [ ] Tab baru dibuka saat offline: halaman "Tidak dapat terhubung", tanpa data.
- [ ] Pengguna yang sedang login memang diminta masuk ulang sekali setelah rilis (kunci sesi `alima-auth`).
- [ ] Repo tidak memuat data pengguna atau data contoh (`js/teks.js` hanya teks antarmuka).

## Catatan hasil uji

| Tanggal | Penguji | Bagian yang diuji | Hasil / temuan |
|---|---|---|---|
|  |  |  |  |

## Keputusan rilis

Jangan menganggap aplikasi siap dipakai pengguna nyata sebelum bagian A sampai F dan H lulus. Temuan yang gagal dicatat di `BUG_AUDIT_*.md` atau dokumen audit baru, dan `SECURITY.md` diperbarui bila ada perubahan kebijakan.
