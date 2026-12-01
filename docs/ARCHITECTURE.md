# Architecture — Alima App

## 1. Gambaran sistem

```text
Pengguna (Dosen / Mahasiswa)
          |
          v
Browser: HTML + CSS + JavaScript ES Modules
          |
          +---- Hosting statis (GitHub Pages atau BiznetGio; lihat DEPLOYMENT_ENVIRONMENTS.md)
          |
          +---- supabase-js 2.49.4 (CDN jsDelivr)
                    |
                    +---- Supabase Auth
                    +---- PostgreSQL + RLS + RPC
                    +---- Supabase Storage (private)
```

Frontend dihosting statis. Browser berkomunikasi langsung dengan Supabase. Tidak ada server aplikasi khusus. Branch live tidak memiliki mode demo.

## 2. Komponen

| Komponen | Tanggung jawab |
|---|---|
| `index.html` | Entry point aplikasi; memanggil `navigate()` dari router |
| `css/style.css` | Gaya global dan komponen |
| `js/deployment-config.js` | URL Supabase dan publishable/anon key |
| `js/pengaturan.js` | Sakelar `fallbackSesi`, kunci sesi auth (`alima-auth`), batas waktu |
| `js/teks.js` | Teks tampilan lokal; halaman awal tidak butuh Supabase |
| `js/koneksi.js` | Klasifikasi kegagalan (jaringan/server/izin/lainnya), status koneksi, banner, kerangka, placeholder |
| `js/sesi-cache.js` | Data terakhir per tab (`sessionStorage`) dan penunjuk profil aktif |
| `js/data.js` | Satu-satunya jalur akses Supabase untuk halaman; aturan fallback ada di sini |
| `js/providers/supabase-client.js` | Memuat pustaka Supabase secara malas dengan batas waktu; berhenti dengan error bila konfigurasi kosong |
| `js/supabase.js` | Re-export `getSupabase` (muat malas) |
| `js/providers/supabase-auth.js` | Session, profil (cache 10 menit), login, register, logout |
| `js/auth.js` | Re-export fungsi autentikasi dari provider |
| `js/router.js` | Hash routing, antrian navigasi, loading/error state, placeholder |
| `js/utils.js` | `escapeHtml`, `safeHttpUrl`, `buatKodeKelas`, `formatTanggal`, `getInitials` |
| `js/pages/login-production.js` | Masuk dan daftar (pendaftaran selalu menjadi mahasiswa) |
| `js/pages/dashboard-production.js` | Dashboard sesuai peran dengan tautan ke modul |
| `js/pages/kelas.js` | Kelas dosen dan mahasiswa, anggota, kode kelas |
| `js/pages/materi.js` | Materi teks, tautan, PDF, MP3 |
| Supabase Auth | Identitas dan autentikasi |
| PostgreSQL | Data aplikasi |
| RLS dan RPC | Pembatasan akses baris dan aksi tepercaya di server |
| Supabase Storage | File materi privat (`materi-files`) |
| GitHub Actions | `ping.yml`: ping Supabase berkala |

## 3. Navigasi

Hash routing, misalnya `#/kelas` dan `#/materi?kelas=<id>`. Router dipanggil saat aplikasi dimuat dan merespons `hashchange`. Navigasi yang masuk saat navigasi lain berjalan diantrikan. Rute yang belum ada menampilkan placeholder "Segera hadir". Halaman baru harus diimpor dan didaftarkan di `router.js`.

## 4. Alur autentikasi

1. Pengguna mendaftar atau login melalui Supabase Auth. Form pendaftaran tidak mengirim peran.
2. Trigger `on_auth_user_created` memanggil `handle_new_user()`, yang membuat profil dengan peran `mahasiswa`.
3. Aplikasi membaca profil dari `profiles` (cache memori 10 menit, dicocokkan dengan `user.id`). Keberadaan sesi dicek tanpa memuat pustaka Supabase (`localStorage` kunci `alima-auth`); tanpa sesi, login/daftar langsung tampil dari `js/teks.js`. Saat internet/Supabase bermasalah, antarmuka memakai penunjuk profil di `sessionStorage` tab (id, nama, peran).
4. Router mengarahkan ke dashboard sesuai peran.
5. Peran `dosen` hanya diberikan administrator lewat SQL Editor.

Cache profil hanya mempengaruhi tampilan; otorisasi sebenarnya ditegakkan RLS. Detail aktual perlu diverifikasi terhadap Supabase.

## 5. Alur materi

1. Dosen memilih tipe materi. Untuk PDF/MP3, klien memeriksa ukuran (maks 50 MB), ekstensi, dan tipe MIME, lalu mengunggah ke `materi-files` dengan path `<kelas_id>/<timestamp>-<uuid>.<ext>` dan `contentType` sesuai tipe.
2. Metadata disimpan di tabel `materi`. Bila insert gagal, file yang sudah terunggah dibersihkan.
3. Mahasiswa anggota kelas meminta akses; aplikasi membuat signed URL berumur 300 detik. Jendela baru dibuka sinkron saat klik agar tidak diblokir popup blocker di ponsel.
4. Hapus materi: baris database dihapus dulu, lalu file Storage.
5. Hapus kelas: file materi dihapus dari Storage lebih dulu (policy Storage memeriksa kelas pemilik file), lalu baris kelas dihapus.

Semua teks dan tautan yang ditampilkan di-escape; URL tautan hanya `http:`/`https:`.

## 6. Alur penilaian pilihan ganda (direncanakan)

1. Mahasiswa mengirim jawaban (hanya sebelum `batas_waktu` dan selama belum bernilai, ditegakkan policy database).
2. Jawaban disimpan di database.
3. Aplikasi memanggil RPC `hitung_nilai_pg(tugas_id, mahasiswa_id)`.
4. Fungsi server membandingkan jawaban dengan kunci di tabel `soal_kunci` (tanpa membedakan huruf besar/kecil dan spasi tepi).
5. Nilai diperbarui; dosen dapat memberi nilai manual lewat `berikan_nilai_jawaban` (0–100).

Kunci jawaban tidak pernah dikirim ke browser mahasiswa. Halaman untuk alur ini belum dibuat.

## 7. Cache dan performa

Profil dicache di memori (10 menit); data terakhir (daftar kelas dan materi) dicache di `sessionStorage` per tab hanya sebagai fallback. Angka performa (navigasi sekitar 3 ms, login sekitar 711 ms) berasal dari pengukuran sebelum perubahan cache dan router terbaru, jadi perlu diukur ulang dan bukan jaminan performa.

## 8. Koneksi terbatas (fallback sesi dan placeholder)

Semua halaman mengambil data lewat `js/data.js`. Bacaan non-sensitif disimpan ke cache sesi tab saat berhasil dan dipakai hanya bila terjadi gangguan jaringan/server; bacaan sensitif tidak pernah disimpan dan diganti placeholder; operasi tulis tidak memakai fallback. Penjelasan lengkap, tabel klasifikasi data, dan cara uji ada di [`FALLBACK_DAN_KONEKSI.md`](FALLBACK_DAN_KONEKSI.md); keputusannya di ADR-0003.

## 9. Batas sistem

- Hosting statis hanya menyajikan aset statis.
- Otorisasi data harus dilakukan oleh Supabase RLS dan RPC.
- Signed URL adalah akses sementara; siapa pun yang memilikinya selama masa berlaku dapat memakainya.
- Validasi MIME di klien bukan bukti isi file; batasan bucket di server tetap yang berwenang.
- Workflow ping bukan jaminan SLA atau jaminan bahwa proyek gratis tidak akan dijeda.
- Skema dasar belum tersimpan di `supabase/migrations/`, sehingga database belum dapat direproduksi dari repository.
