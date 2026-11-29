# Branch Live (khusus produksi)

Branch ini hanya berisi kode produksi: autentikasi, data, dan penyimpanan seluruhnya lewat Supabase.
Tidak ada mode demo, data dummy, atau pemilih mode.

## File yang dihapus dari branch ini

| File | Alasan |
|---|---|
| `dummy-data.js` | Dataset demo, termasuk akun dan password contoh yang publik |
| `js/providers/demo-auth.js` | Provider autentikasi demo |
| `js/pages/login-demo.js` | Login demo |
| `js/pages/dashboard-dosen.js` | Dashboard demo dosen |
| `js/pages/dashboard-mahasiswa.js` | Dashboard demo mahasiswa |
| `js/pages/login.js` | Versi login lama, tidak diimpor jalur aktif |
| `debug-panel.html` | Alat pengembang, tidak boleh publik di produksi |
| `performance-panel.html` | Alat pengembang, tidak boleh publik di produksi |
| `scripts/write-deployment-config.sh` | Skrip pembangkit konfigurasi dua mode; konfigurasi live kini tetap di `js/deployment-config.js` |
| `docs/DEMO_MODE.md` | Tidak relevan untuk branch live |

## File yang diubah

| File | Perubahan |
|---|---|
| `js/auth.js` | Langsung mengekspor fungsi dari `providers/supabase-auth.js` |
| `js/router.js` | Semua cabang demo dihapus; placeholder hanya berlabel "SEGERA HADIR" |
| `js/providers/supabase-client.js` | Pemeriksaan `mode` dihapus; tetap gagal tertutup bila URL atau key kosong |

`js/deployment-config.js` tidak diubah. Kolom `mode` di dalamnya kini tidak dibaca kode mana pun dan boleh dibiarkan atau dihapus.

## Yang masih perlu dirapikan setelahnya

- `README.md`, `docs/DEPLOYMENT_ENVIRONMENTS.md`, `docs/FEATURE_MATRIX.md`, dan `docs/ARCHITECTURE.md` masih menyebut demo.
- `css/style.css` mungkin memuat gaya khusus demo (mis. kelas `demo-pill` yang masih dipakai label "PRODUCTION" di dashboard). Tidak berbahaya, boleh dibiarkan.
- `js/config.example.js` tampaknya sisa pola lama; periksa dulu sebelum dihapus.

## Cara uji setelah perubahan

1. Buka situs: halaman pertama harus login produksi (tab Masuk/Daftar), bukan pilihan akun demo.
2. Buka konsol browser: tidak ada error impor (`demo-auth`, `dummy-data`).
3. Daftar akun baru: harus muncul di Supabase (Authentication dan tabel `profiles`, peran mahasiswa).
4. Login sebagai dosen: buat kelas, buat materi, lalu gabung dengan akun mahasiswa memakai kode kelas.
5. Pastikan `/debug-panel.html` dan `/performance-panel.html` tidak lagi dapat dibuka (404).
6. Kosongkan `supabaseUrl` sementara: aplikasi harus berhenti dengan pesan error, bukan menampilkan data lain.

## Konsekuensi: dua jalur kode

Jika `main` masih berisi demo dan branch ini tidak, kode keduanya akan berbeda. Perbaikan yang dibuat di
`main` pada file bersama (misalnya `router.js`, `kelas.js`, `materi.js`) tidak bisa di-merge begitu saja ke
branch ini tanpa konflik. Pilih salah satu pola kerja:

- **Satu jalur (disarankan bila demo tidak dipakai lagi):** lakukan pembersihan yang sama di `main`, lalu
  hapus branch demo. Pemeliharaan paling sederhana.
- **Dua jalur:** kerjakan fitur bersama di `main`, lalu bawa ke branch live dengan cherry-pick atau
  merge manual dan selesaikan konfliknya setiap rilis.
