# Fallback Sesi dan Placeholder (Koneksi Terbatas)

Dokumen ini menjelaskan apa yang tampil saat internet atau Supabase tidak tersedia. Keputusannya dicatat di [`adr/0003-fallback-sesi-dan-placeholder.md`](adr/0003-fallback-sesi-dan-placeholder.md).

**Prinsip:** tidak ada data tiruan. Repo hanya memuat kerangka (teks antarmuka dan struktur kosong). Satu-satunya "data" yang dapat tampil saat koneksi bermasalah adalah data milik pengguna itu sendiri yang sudah berhasil dimuat di tab yang sama.

## 1. Tiga lapis

| Lapis | Sumber | Isi | Umur |
|---|---|---|---|
| Teks tampilan | `js/teks.js` (di repo) | Label, judul, pesan, teks login/daftar | Selalu ada; tidak butuh Supabase |
| Data terakhir sesi | `sessionStorage` tab | Daftar kelas dan daftar materi (non-sensitif) milik pengguna | Hilang saat tab ditutup, logout, atau pengguna berganti |
| Placeholder | Dihasilkan kode | Kerangka kosong dan pesan "data tidak dapat diperlihatkan" | Hanya saat data tidak tersedia |

## 2. Perilaku per situasi

| Situasi | Yang tampil |
|---|---|
| Belum login (internet mati / CDN gagal) | Halaman login dan daftar tampil normal dari `teks.js`. Menekan tombol menampilkan pesan koneksi yang ramah |
| Sudah login, internet putus, tab yang sama | Data terakhir dari sesi tab + banner "mode baca saja" |
| Sudah login, internet putus, belum pernah memuat halaman itu | Kerangka kosong + banner |
| Tab baru atau tab dibuka kembali saat offline | Halaman "Tidak dapat terhubung" (tidak ada data) |
| Server/database error (5xx, 408, 429) | Sama dengan internet putus |
| Tidak berhak (401/403) atau galat lain | **Bukan** fallback: pesan error apa adanya |
| Hasil kosong karena RLS | Data kosong yang asli, bukan fallback |

## 3. Klasifikasi data

| Data | Di-cache sesi? | Saat koneksi bermasalah |
|---|---|---|
| Daftar kelas (nama, kode kelas, tanggal) | Ya | Data terakhir sesi |
| Daftar materi (judul, tipe, isi teks, tautan, `file_key`) | Ya | Data terakhir sesi |
| Profil sendiri (id, nama, peran) | Ya (penunjuk sesi, tanpa email) | Dipakai untuk antarmuka saja |
| Daftar anggota (nama dan email orang lain) | **Tidak** | Placeholder "Data tidak dapat diperlihatkan karena …" |
| Nilai, jawaban, kunci jawaban | **Tidak** | Placeholder (halamannya belum ada) |
| Signed URL file | **Tidak** | Tombol "Perlu koneksi" dinonaktifkan |

Mengubah klasifikasi: tandai `sensitif: true` pada fungsi bacaan di `js/data.js`, atau hapus pemanggilan `simpanSesi`. Daftar kategori sensitif di tabel ini harus ikut diperbarui.

## 4. Aturan yang ditegakkan kode

1. **Auth tidak pernah di-fallback.** Tidak ada login lokal, peran bawaan, atau akun contoh. Penunjuk profil sesi hanya menentukan tampilan.
2. **Fallback hanya untuk gangguan nyata:** internet putus, timeout, pustaka CDN gagal dimuat, atau 5xx/408/429. Status 401/403 dan galat lain ditampilkan sebagai error.
3. **Mode baca saja.** Tombol buat, hapus, gabung, unggah, dan keluarkan anggota dinonaktifkan. Tidak ada antrean tulis. Bila sebuah operasi tulis tetap dicoba dan gagal, pesan ramah ditampilkan dan tidak ada yang disimpan lokal.
4. **Tampilan jujur.** Banner selalu menyebut alasan dan jam data diambil; setiap placeholder menyebut penyebabnya.
5. **Cache terisolasi per pengguna** (id pengguna ada di kunci), dibuang saat logout, login baru, atau pengguna berganti di tab yang sama.
6. **Tidak ada data nyata di repo.** `js/teks.js` hanya berisi teks antarmuka.
7. **Tombol "Coba lagi" tidak memuat ulang halaman** (memuat ulang saat offline bisa membuat tab kosong); ia menjalankan ulang router.

## 5. Berkas terkait

| Berkas | Peran |
|---|---|
| `js/pengaturan.js` | Sakelar `fallbackSesi`, kunci sesi auth, batas waktu |
| `js/teks.js` | Teks tampilan lokal |
| `js/koneksi.js` | Klasifikasi kegagalan, status koneksi, banner, kerangka, placeholder |
| `js/sesi-cache.js` | Penyimpanan data terakhir per tab dan penunjuk profil |
| `js/data.js` | Satu-satunya jalur akses Supabase untuk halaman; aturan fallback ada di sini |
| `js/providers/supabase-client.js` | Memuat pustaka Supabase secara malas dengan batas waktu |
| `js/providers/supabase-auth.js` | Sesi, profil, login, daftar, logout; profil dari sesi tab bila offline |
| `tests/*.test.mjs` | Uji otomatis tanpa dependensi |

Mematikan fallback: ubah `fallbackSesi` menjadi `false` di `js/pengaturan.js`. Kegagalan koneksi lalu tampil sebagai error.

## 6. Menjalankan uji otomatis

Uji memakai Node dan klien Supabase palsu, tanpa jaringan dan tanpa database:

```text
node tests/fallback.test.mjs
node tests/auth-offline.test.mjs
```

`auth-offline` membutuhkan `js/deployment-config.js` (nilai apa pun cukup). Uji ini tidak menggantikan uji di browser dan di project Supabase aktual.

## 7. Uji manual di browser

1. Buka situs, daftar/login seperti biasa, buka halaman Kelas dan Materi.
2. Di DevTools, tab Network, pilih *Offline*, lalu tekan "Coba lagi": banner muncul, data terakhir tetap tampil, tombol tulis nonaktif, "Lihat Anggota" menampilkan placeholder.
3. Kembali online, tekan "Coba lagi": banner hilang dan tombol aktif.
4. Blokir domain `supabase.co` dan `cdn.jsdelivr.net`, muat ulang saat belum login: halaman login tetap tampil.
5. Logout, lalu cek `sessionStorage` (Application tab): tidak ada kunci berawalan `alima:sesi:`.
6. Tutup tab, buka lagi saat offline: halaman "Tidak dapat terhubung", tanpa data.

## 8. Keterbatasan yang perlu diketahui

- **Situs tetap harus termuat.** Fallback bekerja setelah aplikasi dimuat. Membuka situs dari nol saat host atau internet mati memerlukan service worker/PWA, yang belum ada.
- **Data bisa basi.** Banner menampilkan jam pengambilan; data tidak diperbarui sampai koneksi pulih dan pengguna menekan "Coba lagi".
- **`sessionStorage` terbaca oleh skrip di halaman yang sama.** Karena itu seluruh output tetap di-escape dan data sensitif tidak disimpan (lihat `SECURITY.md`).
- **Kode kelas dianggap non-sensitif** (terlihat pada kartu kelas milik pengguna sendiri) dan ikut tersimpan di sesi tab. Ubah bila kebijakan berubah.
- **Pengguna yang sedang login akan diminta masuk sekali lagi** setelah rilis ini, karena kunci sesi Supabase diganti menjadi `alima-auth`.
- Uji otomatis memakai klien palsu. Perilaku nyata Supabase terhadap error jaringan (mis. refresh token saat offline) perlu dikonfirmasi di browser.
