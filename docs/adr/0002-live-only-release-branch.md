# ADR-0002: Branch `realese` Khusus Live Tanpa Kode Demo

- Status: Accepted (arahan pemilik repo, 2026-11-29)
- Tanggal: 2026-11-29
- Mengubah sebagian: keputusan deployment di `DEPLOYMENT_ENVIRONMENTS.md` versi sebelumnya (satu basis kode dengan konfigurasi demo/produksi dibangkitkan saat build)

## Konteks

Rancangan awal memakai satu basis kode dengan dua mode (`demo` dan `production`) yang dipilih saat deployment lewat `js/deployment-config.js`. Branch `main` untuk demo dan branch rilis untuk produksi. Dalam praktiknya workflow deploy belum ada, hosting produksi belum final, dan situs live perlu segera memakai Supabase. Basis kode bersama juga membawa file demo (`dummy-data.js`, akun contoh dengan password publik, provider dan halaman demo) serta alat pengembang yang ikut tersaji publik.

## Keputusan

Branch `realese` dipakai khusus untuk **live**:

- Seluruh kode demo, data dummy, dan alat pengembang dihapus dari branch ini.
- `js/auth.js` langsung memakai `providers/supabase-auth.js`; `js/router.js` tidak memiliki cabang demo; `js/providers/supabase-client.js` gagal tertutup bila konfigurasi kosong.
- `js/deployment-config.js` berisi mode `production`, URL Supabase, dan publishable/anon key (kolom `mode` tidak lagi dibaca).
- Branch `main` boleh tetap berisi versi demo.

## Alternatif

1. **Satu jalur kode dengan mode dibangkitkan CI/CD** (rancangan awal). Satu basis kode, tetapi butuh workflow, GitHub Environments, dan dua target hosting yang belum siap; file demo tetap ikut dalam repository dan mudah terdeploy keliru.
2. **Hapus demo dari semua branch** dan pakai satu jalur saja. Pemeliharaan paling sederhana; dipertimbangkan bila demo tidak lagi dibutuhkan.
3. **Dua repository terpisah** (demo dan live). Isolasi paling kuat, tetapi pengelolaan ganda.

## Konsekuensi

- Dua jalur kode dapat berbeda. Perbaikan pada file bersama (`router.js`, `kelas.js`, `materi.js`, `auth.js`) tidak bisa di-merge begitu saja antar-branch tanpa konflik; perlu cherry-pick atau merge manual setiap rilis.
- Dokumentasi harus mengikuti branch masing-masing; dokumen di branch ini hanya menjelaskan versi live.
- Nama branch saat ini `realese` (ejaan); bila diganti menjadi `release`, perbarui sumber hosting dan referensi dokumen.
- Hosting live (GitHub Pages dari branch ini atau BiznetGio) tetap harus ditetapkan dan diverifikasi.
- Masalah terbuka: keputusan akhir apakah `main` juga dibersihkan dari demo (alternatif 2).

## Validasi

- Halaman pertama adalah login produksi; tidak ada impor ke file demo di konsol.
- Konfigurasi kosong membuat aplikasi berhenti dengan pesan error.
- File `dummy-data.js`, provider demo, dan alat pengembang tidak ada di artefak yang di-deploy.
- Checklist di `GO_LIVE_CHECKLIST.md` lulus sebelum dipakai pengguna nyata.
