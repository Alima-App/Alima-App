# ADR-0003: Fallback Sesi Tab dan Placeholder Saat Koneksi Terbatas

- Status: Accepted (arahan pemilik repo, 2026-11-29)
- Tanggal: 2026-11-29
- Melengkapi: ADR-0002 (branch live tanpa kode demo). Larangan data dummy di ADR-0002 **tetap berlaku**.

## Konteks

Aplikasi live bergantung penuh pada Supabase. Sebelum perubahan ini, seluruh aplikasi (termasuk halaman login) tidak dapat tampil bila pustaka Supabase dari CDN atau internet tidak tersedia, karena pustaka dimuat saat aplikasi dibuka. Pemilik repo ingin: (1) tampilan awal tidak memerlukan data dari Supabase, (2) pengguna yang sudah login tetap dapat melihat datanya selama tab belum ditutup, (3) data sensitif diganti placeholder, dan (4) repo tidak memuat data pengguna sama sekali.

Rancangan lebih awal (analisis 2026-11-29) juga menimbang data placeholder statis di repo sebagai fallback. Opsi itu **tidak dipilih** karena data contoh yang tampil seperti data asli dapat menyesatkan dan berkas repo bersifat publik.

## Keputusan

1. **Teks tampilan lokal.** Semua teks halaman awal (login, daftar, pesan koneksi) ada di `js/teks.js`. Pustaka Supabase dimuat malas; halaman login tampil tanpa jaringan bila tidak ada sesi tersimpan.
2. **Data terakhir per sesi tab.** Daftar kelas dan daftar materi disimpan di `sessionStorage` per pengguna setelah berhasil dimuat, dan dipakai hanya saat internet/Supabase gagal (jaringan, timeout, 5xx/408/429). Cache hilang saat tab ditutup, logout, login baru, atau pengguna berganti.
3. **Placeholder untuk data sensitif.** Daftar anggota (nama dan email orang lain), nilai, jawaban, kunci jawaban, dan signed URL tidak pernah disimpan dan diganti placeholder yang menyebut penyebabnya.
4. **Auth tidak pernah di-fallback.** Tidak ada login atau peran lokal.
5. **Mode baca saja.** Operasi tulis dinonaktifkan saat koneksi terbatas dan tidak diantre.
6. **Fallback hanya untuk gangguan nyata.** 401/403, galat validasi, dan hasil kosong karena RLS ditampilkan apa adanya.
7. **Repo hanya berisi kerangka:** teks antarmuka dan kode; tidak ada contoh nama, email, kelas, atau nilai.
8. **Satu jalur akses data.** Halaman memakai `js/data.js`; aturan fallback hanya ada di sana. Sakelar `fallbackSesi` di `js/pengaturan.js` mematikan seluruh fallback.

## Alternatif

- **Placeholder data statis di repo.** Ditolak (risiko menyesatkan, publik di repo).
- **Cache lintas sesi (`localStorage`/IndexedDB).** Ditolak: bertahan setelah tab ditutup dan berisiko di perangkat bersama; bertentangan dengan keinginan pemilik.
- **Antrean tulis offline.** Ditunda: rawan konflik dan data ganda.
- **Service worker/PWA.** Ditunda: akan memungkinkan membuka aplikasi dari nol saat offline, tetapi menambah kompleksitas.

## Konsekuensi

- Pengguna dapat melihat data yang basi; banner dengan alasan dan jam pengambilan wajib ditampilkan.
- `sessionStorage` terbaca skrip di halaman yang sama, sehingga disiplin escape output (XSS) dan larangan menyimpan data sensitif menjadi lebih penting.
- Kunci sesi Supabase Auth diganti menjadi `alima-auth`; pengguna yang sedang login harus masuk sekali lagi setelah rilis.
- Perubahan ini hanya ada di branch live. Bila branch demo dipertahankan, kedua jalur kode makin berbeda (lihat ADR-0002).
- Menambah halaman/data baru berarti memutuskan klasifikasinya (sensitif atau tidak) di `js/data.js` dan memperbarui `FALLBACK_DAN_KONEKSI.md`.

## Validasi

- `node tests/fallback.test.mjs` dan `node tests/auth-offline.test.mjs` lulus.
- Uji manual di browser sesuai `FALLBACK_DAN_KONEKSI.md` bagian 7.
- Tidak ada data pengguna, kunci jawaban, atau signed URL di `sessionStorage`.
- Repo tidak memuat data pengguna asli.
