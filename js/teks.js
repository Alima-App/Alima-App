// Teks tampilan statis. Seluruh teks di sini tersimpan lokal di repo, sehingga halaman awal
// (login, daftar, pesan koneksi) tampil tanpa memuat apa pun dari Supabase.
// Hanya KERANGKA teks: tidak ada data pengguna.

export const teks = Object.freeze({
  aplikasi: Object.freeze({
    nama: 'Alima',
    deskripsi: 'Ruang belajar digital bahasa Arab untuk dosen dan mahasiswa.'
  }),

  login: Object.freeze({
    tabMasuk: 'Masuk',
    tabDaftar: 'Daftar',
    namaLengkap: 'Nama lengkap',
    email: 'Email',
    password: 'Password',
    tombolMasuk: 'Masuk',
    tombolDaftar: 'Buat akun',
    catatanDaftar: 'Akun baru terdaftar sebagai mahasiswa. Akun dosen dibuat oleh administrator.',
    catatanBawah: 'Lingkungan produksi · Akun dan data tersimpan melalui Supabase.',
    memproses: 'Memproses…',
    daftarButuhKonfirmasi: 'Pendaftaran berhasil. Periksa email untuk konfirmasi sebelum masuk.',
    gagalUmum: 'Tidak dapat memproses akun.',
    gagalJaringan: 'Tidak dapat terhubung ke server. Periksa koneksi internet lalu coba lagi.',
    gagalServer: 'Server sedang bermasalah. Coba lagi beberapa saat lagi.'
  }),

  koneksi: Object.freeze({
    alasan: Object.freeze({
      jaringan: 'koneksi internet bermasalah',
      server: 'database sedang bermasalah'
    }),
    bannerSesi: (alasan, waktu) =>
      `Menampilkan data terakhir dari sesi ini${waktu ? ` (diambil pukul ${waktu})` : ''} karena ${alasan}. Mode baca saja.`,
    bannerKosong: alasan => `Data belum dapat dimuat karena ${alasan}. Mode baca saja.`,
    bannerUmum: alasan =>
      `Koneksi terbatas karena ${alasan}. Fitur yang mengubah data dinonaktifkan sampai terhubung kembali.`,
    cobaLagi: 'Coba lagi',
    bacaSaja: 'Tidak tersedia saat koneksi terbatas',
    perluKoneksi: 'Perlu koneksi',
    sensitif: alasan => `Data tidak dapat diperlihatkan karena ${alasan}.`,
    gagalMuat: alasan => `Data tidak dapat dimuat karena ${alasan}.`,
    gagalTulis: 'Perubahan tidak dapat disimpan karena koneksi internet atau database bermasalah. Coba lagi setelah terhubung.',
    izinDitolak: 'Kamu tidak memiliki akses ke data ini, atau sesi sudah berakhir. Silakan masuk lagi.',
    judulTerputus: 'Tidak dapat terhubung',
    isiTerputus: 'Aplikasi belum dapat menghubungi server. Periksa koneksi internet lalu coba lagi.'
  }),

  umum: Object.freeze({
    judulError: 'Aplikasi tidak dapat dimuat',
    segera: 'SEGERA HADIR',
    fiturDisiapkan: 'Fitur sedang disiapkan',
    belumTersedia: 'Halaman ini belum tersedia. Fitur sedang dalam pengembangan.',
    kembaliDashboard: '← Kembali ke dashboard'
  }),

  materi: Object.freeze({
    judul: 'Materi',
    kelasTidakDitemukan: 'Kelas tidak ditemukan atau kamu tidak memiliki akses.'
  })
});
