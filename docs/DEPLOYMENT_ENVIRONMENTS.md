# Lingkungan Live (Produksi)

> Dokumen ini menggantikan versi sebelumnya yang membahas dua lingkungan (demo dan produksi). Branch `realese` hanya berisi versi live. Keputusan dan konsekuensinya dicatat di [`adr/0002-live-only-release-branch.md`](adr/0002-live-only-release-branch.md).

## Keputusan deployment

| Lingkungan | Branch sumber | Hosting | Backend |
|---|---|---|---|
| Live | `realese` | **Belum final**: GitHub Pages (sumber branch `realese`) atau BiznetGio. Perlu dikonfirmasi pemilik repo | Supabase produksi |
| Demo (jika masih dipertahankan) | `main` | GitHub Pages | Data simulasi lokal; tidak ada di branch ini |

Catatan nama branch: ejaan saat ini `realese`. Branch dapat diganti nama menjadi `release` di pengaturan GitHub; setelah itu sumber hosting dan referensi di dokumen perlu disesuaikan.

## Prinsip

- Branch live tidak berisi `dummy-data.js`, provider demo, halaman demo, atau alat pengembang (`debug-panel.html`, `performance-panel.html`).
- Tidak ada fallback ke data dummy. Konfigurasi kosong harus membuat aplikasi berhenti dengan pesan error.
- Saat internet atau Supabase bermasalah, aplikasi hanya menampilkan data terakhir dari sesi tab pengguna (mode baca saja) dan placeholder untuk data sensitif. Lihat [`FALLBACK_DAN_KONEKSI.md`](FALLBACK_DAN_KONEKSI.md).
- Tidak ada pemilih mode pada UI.
- `js/deployment-config.js` berisi URL project Supabase dan **publishable/anon key**. Key ini memang dirancang terlihat di browser; keamanannya bergantung pada RLS yang benar. Service-role/secret key dilarang di frontend, repository, issue, dan log.
- Data akun contoh (`@alima.test`) tidak boleh ada di project Supabase produksi.

## Bentuk `js/deployment-config.js`

```js
export const deployment = Object.freeze({
  mode: 'production',
  supabaseUrl: 'https://<project-ref>.supabase.co',
  supabaseAnonKey: '<publishable-atau-anon-key>'
});
```

Kolom `mode` tidak lagi dibaca kode mana pun di branch ini dan boleh dihapus.

## Langkah go-live

1. **Backup** database Supabase (paket gratis tidak punya backup otomatis).
2. **Jalankan migrasi** `supabase/migrations/20261126090000_harden_answers_grading_storage.sql` di SQL Editor, setelah membandingkan skema, grant, policy, dan bucket aktual. Baca pesan `NOTICE` (duplikat kode kelas, helper `insert_dummy_profile`). Migrasi berhenti dengan pesan jelas bila kolom `tugas.batas_waktu` atau `jawaban.nilai` tidak ada.
3. **Supabase Auth → URL configuration:** isi Site URL dan Redirect URLs dengan alamat situs live agar tautan konfirmasi email berfungsi.
4. **Buat akun dosen.** Daftar lewat aplikasi, lalu jalankan di SQL Editor (ganti emailnya):
   ```sql
   update public.profiles set peran = 'dosen' where email = 'email-dosen@contoh.com';
   ```
5. **Atur hosting.**
   - *GitHub Pages:* Settings → Pages → pilih branch `realese` sebagai sumber.
   - *BiznetGio:* konfirmasi dulu metode upload yang didukung paket (FTPS/SFTP), lalu buat workflow deploy. Workflow ini belum ada di repository.
6. **Jalankan** [`GO_LIVE_CHECKLIST.md`](GO_LIVE_CHECKLIST.md).
7. **Informasikan pengguna** bahwa mereka perlu masuk sekali lagi setelah rilis ini: kunci sesi Supabase Auth diganti menjadi `alima-auth` (`js/pengaturan.js`).

## Secrets untuk workflow

| Nama | Jenis | Dipakai oleh | Keterangan |
|---|---|---|---|
| `SUPABASE_URL` | Secret/Variable | `ping.yml` | URL project Supabase |
| `SUPABASE_KEY` | Secret | `ping.yml` | Publishable/anon key, **bukan** service-role |
| `FTP_HOST`, `FTP_USERNAME`, `FTP_PASSWORD`, `FTP_TARGET_DIR` | Secret/Variable | Workflow BiznetGio (belum ada) | Hanya bila memilih BiznetGio; gunakan FTPS |

Jangan menambahkan nilai secrets ke repository, issue, dokumentasi publik, atau log.

## Kondisi implementasi saat ini (diperiksa 29 November 2026)

- Branch `realese` ada; `js/deployment-config.js` bermode `production` dengan URL dan publishable key terisi.
- File demo sudah dihapus dari root dan `js/pages/`; `js/auth.js`, `js/router.js`, dan `js/providers/supabase-client.js` sudah versi live-only.
- Workflow yang ada hanya `.github/workflows/ping.yml`; workflow deploy belum tersedia.
- **Belum diverifikasi:** sumber GitHub Pages yang aktif, apakah migrasi SQL sudah dijalankan, konfigurasi Auth Supabase, dan perilaku aplikasi di browser.
- Di `js/` terdapat file `supabase-client.js` yang tidak diimpor siapa pun (salinan yang terletak di folder salah). Sebaiknya dihapus; yang dipakai adalah `js/providers/supabase-client.js`.

## Catatan kapasitas dan biaya

Hosting hanya menyajikan frontend statis; database, autentikasi, dan penyimpanan file ditangani Supabase. Kelayakan untuk sekitar 500 mahasiswa perlu diuji melalui skenario akses bersamaan dan pemantauan kuota Supabase. Keberhasilan hosting statis saja tidak membuktikan kapasitas keseluruhan aplikasi.
