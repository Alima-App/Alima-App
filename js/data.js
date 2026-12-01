import { getSupabase } from './providers/supabase-client.js';
import { pengaturan } from './pengaturan.js';
import { teks } from './teks.js';
import { buatKodeKelas } from './utils.js';
import { jenisKegagalan, tandaiTerputus, tandaiPulih, alasanTeks } from './koneksi.js';
import { simpanSesi, bacaSesi, hapusKunciSesi } from './sesi-cache.js';

// ─────────────────────────────────────────────────────────────────────────────
// LAPISAN DATA
//
// Semua halaman mengambil data lewat modul ini. Aturan fallback ada di satu tempat:
//
//  * BACAAN non-sensitif (daftar kelas, daftar materi):
//      sukses                     -> { sumber: 'live' } dan disimpan ke cache sesi tab
//      gagal jaringan/server      -> data terakhir sesi ini { sumber: 'sesi' },
//                                    atau { sumber: 'kosong' } bila belum pernah dimuat
//      gagal izin (401/403)/lain  -> { sumber: 'galat' }  (TIDAK PERNAH diganti fallback)
//      hasil kosong karena RLS    -> data kosong asli { sumber: 'live' }
//
//  * BACAAN sensitif (anggota kelas = nama/email orang lain):
//      tidak pernah di-cache; saat gagal jaringan/server -> { sumber: 'tidak-tersedia' }
//
//  * TULIS (buat/hapus/gabung/unggah): tidak pernah memakai fallback dan tidak diantre.
//      Saat gagal jaringan/server -> error dengan pesan ramah.
// ─────────────────────────────────────────────────────────────────────────────

export const BUCKET_MATERI = 'materi-files';

let penyediaKlien = getSupabase;
// Hanya untuk pengujian otomatis (tests/fallback.test.mjs).
export function aturPenyediaKlienUntukUji(fn) {
  penyediaKlien = fn || getSupabase;
}

function pesanGalat(jenis, err) {
  if (jenis === 'izin') return teks.koneksi.izinDitolak;
  if (jenis === 'jaringan' || jenis === 'server') return teks.koneksi.gagalMuat(alasanTeks(jenis));
  return String((err && err.message) || err || 'Terjadi kesalahan.');
}

function hasilGagal({ profil, kunci, sensitif, sumberGalat }) {
  const jenis = jenisKegagalan(sumberGalat);
  const err = sumberGalat && typeof sumberGalat === 'object' && 'error' in sumberGalat ? sumberGalat.error : sumberGalat;

  if (jenis === 'jaringan' || jenis === 'server') {
    tandaiTerputus(jenis);
    if (pengaturan.fallbackSesi) {
      if (sensitif) return { data: null, sumber: 'tidak-tersedia', jenis };
      const tersimpan = profil && profil.id ? bacaSesi(profil.id, kunci) : null;
      if (tersimpan) return { data: tersimpan.data, sumber: 'sesi', waktu: tersimpan.waktu, jenis };
      return { data: null, sumber: 'kosong', jenis };
    }
  }
  return { data: null, sumber: 'galat', jenis, error: { message: pesanGalat(jenis, err) } };
}

export async function bacaDenganFallback({ profil, kunci, sensitif = false, ambil }) {
  try {
    const klien = await penyediaKlien();
    const hasil = await ambil(klien);
    if (!hasil.error) {
      tandaiPulih();
      if (!sensitif && profil && profil.id) simpanSesi(profil.id, kunci, hasil.data);
      return { data: hasil.data, sumber: 'live' };
    }
    return hasilGagal({ profil, kunci, sensitif, sumberGalat: hasil });
  } catch (err) {
    return hasilGagal({ profil, kunci, sensitif, sumberGalat: err });
  }
}

// Operasi tulis / langsung: tanpa cache dan tanpa fallback.
async function jalankanLangsung(fn) {
  try {
    const klien = await penyediaKlien();
    const hasil = await fn(klien);
    if (hasil && hasil.error) {
      const jenis = jenisKegagalan(hasil);
      if (jenis === 'jaringan' || jenis === 'server') {
        tandaiTerputus(jenis);
        return { ...hasil, error: { message: teks.koneksi.gagalTulis, jenis } };
      }
      return hasil;
    }
    tandaiPulih();
    return hasil;
  } catch (err) {
    const jenis = jenisKegagalan(err);
    if (jenis === 'jaringan' || jenis === 'server') {
      tandaiTerputus(jenis);
      return { data: null, error: { message: teks.koneksi.gagalTulis, jenis } };
    }
    return { data: null, error: { message: String((err && err.message) || err) } };
  }
}

// ─────────────────────────────────────────
// BACAAN
// ─────────────────────────────────────────
export function ambilDaftarKelas(profil) {
  return bacaDenganFallback({
    profil,
    kunci: 'kelas',
    ambil: (k) => profil.peran === 'dosen'
      ? k.from('kelas').select('*').eq('pengajar_id', profil.id).order('created_at', { ascending: false })
      : k.from('kelas').select('*, anggota_kelas!inner(mahasiswa_id, joined_at)')
          .eq('anggota_kelas.mahasiswa_id', profil.id).order('created_at', { ascending: false })
  });
}

export function ambilKelas(profil, kelasId) {
  return bacaDenganFallback({
    profil,
    kunci: `kelas:${kelasId}`,
    ambil: (k) => k.from('kelas').select('id, nama').eq('id', kelasId).single()
  });
}

export function ambilDaftarMateri(profil, kelasId) {
  return bacaDenganFallback({
    profil,
    kunci: `materi:${kelasId}`,
    ambil: (k) => k.from('materi').select('*').eq('kelas_id', kelasId).order('urutan', { ascending: true })
  });
}

// SENSITIF: berisi nama dan email orang lain. Tidak pernah di-cache.
export function ambilAnggotaKelas(profil, kelasId) {
  return bacaDenganFallback({
    profil,
    kunci: `anggota:${kelasId}`,
    sensitif: true,
    ambil: (k) => k.from('anggota_kelas').select('mahasiswa_id, joined_at, profiles(nama, email)').eq('kelas_id', kelasId)
  });
}

// ─────────────────────────────────────────
// TULIS
// ─────────────────────────────────────────
// Mengulang dengan kode baru hanya saat terjadi bentrok kode (unique violation 23505).
export async function buatKelas(profil, nama) {
  let terakhir = null;
  for (let percobaan = 0; percobaan < 5; percobaan++) {
    const hasil = await jalankanLangsung((k) =>
      k.from('kelas').insert({ nama, kode: buatKodeKelas(), pengajar_id: profil.id })
    );
    if (!hasil.error) {
      hapusKunciSesi(profil.id, 'kelas');
      return { error: null };
    }
    terakhir = hasil.error;
    if (hasil.error.code !== '23505') break;
  }
  return { error: terakhir };
}

// File materi dihapus dari Storage LEBIH DULU, karena policy Storage memeriksa bahwa
// kelas pemilik file masih ada. Jika penghapusan file gagal, kelas tidak disentuh.
export async function hapusKelas(profil, kelasId) {
  const baca = await jalankanLangsung((k) =>
    k.from('materi').select('file_key').eq('kelas_id', kelasId).not('file_key', 'is', null)
  );
  if (baca.error) return { error: baca.error };

  const keys = (baca.data || []).map((f) => f.file_key).filter(Boolean);
  if (keys.length > 0) {
    const file = await jalankanLangsung((k) => k.storage.from(BUCKET_MATERI).remove(keys));
    if (file.error) return { error: file.error };
  }

  const hapus = await jalankanLangsung((k) => k.from('kelas').delete().eq('id', kelasId));
  if (hapus.error) return { error: hapus.error };

  hapusKunciSesi(profil.id, 'kelas');
  hapusKunciSesi(profil.id, `kelas:${kelasId}`);
  hapusKunciSesi(profil.id, `materi:${kelasId}`);
  return { error: null };
}

// Bergabung melalui RPC atomik; mahasiswa tidak memiliki INSERT langsung.
export async function gabungKelas(profil, kode) {
  const hasil = await jalankanLangsung((k) => k.rpc('gabung_kelas_by_kode', { p_kode: kode }));
  if (!hasil.error) hapusKunciSesi(profil.id, 'kelas');
  return { error: hasil.error || null };
}

export async function keluarkanAnggota(kelasId, mahasiswaId) {
  const hasil = await jalankanLangsung((k) =>
    k.from('anggota_kelas').delete().eq('kelas_id', kelasId).eq('mahasiswa_id', mahasiswaId)
  );
  return { error: hasil.error || null };
}

export async function unggahFileMateri(fileKey, file, contentType) {
  const hasil = await jalankanLangsung((k) =>
    k.storage.from(BUCKET_MATERI).upload(fileKey, file, { cacheControl: '3600', upsert: false, contentType })
  );
  return { error: hasil.error || null };
}

export async function hapusFileMateri(keys) {
  const hasil = await jalankanLangsung((k) => k.storage.from(BUCKET_MATERI).remove(keys));
  return { error: hasil.error || null };
}

export async function simpanMateri(profil, payload) {
  const hasil = await jalankanLangsung((k) => k.from('materi').insert(payload));
  if (!hasil.error) hapusKunciSesi(profil.id, `materi:${payload.kelas_id}`);
  return { error: hasil.error || null };
}

// Hapus baris database dulu; file Storage dihapus setelahnya (best-effort).
export async function hapusMateri(profil, kelasId, materiId) {
  const baca = await jalankanLangsung((k) => k.from('materi').select('file_key').eq('id', materiId).single());
  if (baca.error) return { error: baca.error };

  const hapus = await jalankanLangsung((k) => k.from('materi').delete().eq('id', materiId));
  if (hapus.error) return { error: hapus.error };

  hapusKunciSesi(profil.id, `materi:${kelasId}`);

  const fileKey = baca.data && baca.data.file_key;
  if (fileKey) {
    const file = await jalankanLangsung((k) => k.storage.from(BUCKET_MATERI).remove([fileKey]));
    if (file.error) console.warn('File materi gagal dihapus dari Storage:', file.error.message);
  }
  return { error: null };
}

// Signed URL bersifat sementara (300 detik) dan TIDAK pernah di-cache.
export async function buatTautanFile(fileKey) {
  const hasil = await jalankanLangsung((k) => k.storage.from(BUCKET_MATERI).createSignedUrl(fileKey, 300));
  if (hasil.error || !hasil.data || !hasil.data.signedUrl) {
    return { url: null, error: hasil.error || { message: 'Tautan tidak tersedia.' } };
  }
  return { url: hasil.data.signedUrl, error: null };
}
