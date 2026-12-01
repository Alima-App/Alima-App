// Pengaturan perilaku klien. Tidak berisi rahasia.
export const pengaturan = Object.freeze({
  // true  = bila internet/Supabase tidak tersedia, tampilkan data terakhir dari SESI TAB ini
  //         (mode baca saja). Data sensitif tetap ditutup placeholder.
  // false = fallback dimatikan; kegagalan langsung ditampilkan sebagai error.
  fallbackSesi: true,

  // Kunci localStorage untuk sesi Supabase Auth. Dibuat eksplisit agar keberadaan sesi
  // dapat dicek tanpa memuat pustaka Supabase (halaman login tampil tanpa jaringan).
  // Catatan: mengubah kunci ini membuat pengguna yang sedang login harus masuk sekali lagi.
  kunciSesiAuth: 'alima-auth',

  timeoutSdkMs: 8000,        // memuat pustaka Supabase dari CDN
  timeoutRequestMs: 15000,   // permintaan API/database
  timeoutUnggahMs: 300000    // permintaan Storage (unggah file hingga 50 MB)
});
