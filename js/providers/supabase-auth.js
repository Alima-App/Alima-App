import { getSupabase } from './supabase-client.js';
import { pengaturan } from '../pengaturan.js';
import { jenisKegagalan, tandaiTerputus, tandaiPulih } from '../koneksi.js';
import { simpanProfilAktif, bacaProfilAktif, hapusSemuaSesi } from '../sesi-cache.js';

// Profil di memori kedaluwarsa 10 menit supaya perubahan peran di database ikut terbaca.
// Cache hanya mempengaruhi tampilan; otorisasi sebenarnya ditegakkan RLS di Supabase.
const PROFIL_TTL_MS = 10 * 60 * 1000;
let profilMemori = null; // { userId, data, waktu }
let listenerTerpasang = false;

// Cek cepat TANPA memuat pustaka Supabase: apakah ada sesi tersimpan di perangkat.
export function adaSesiTersimpan() {
  try {
    return localStorage.getItem(pengaturan.kunciSesiAuth) !== null;
  } catch {
    return false;
  }
}

function profilDariSesi(jenis) {
  if (!pengaturan.fallbackSesi) return null;
  const profil = bacaProfilAktif();
  if (!profil) return null;
  tandaiTerputus(jenis);
  return profil;
}

function galatTerputus(jenis, asal) {
  const err = new Error('Tidak dapat terhubung ke server.');
  err.jenis = jenis === 'server' ? 'server' : 'jaringan';
  if (asal) err.cause = asal;
  return err;
}

export async function getSession() {
  const supabase = await getSupabase();
  if (!listenerTerpasang) {
    listenerTerpasang = true;
    supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' || event === 'USER_UPDATED') profilMemori = null;
      if (event === 'SIGNED_OUT') hapusSemuaSesi();
    });
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function getProfile() {
  // Tidak ada sesi tersimpan: tidak perlu menyentuh jaringan atau pustaka Supabase.
  if (!adaSesiTersimpan()) {
    profilMemori = null;
    hapusSemuaSesi();
    return null;
  }

  // Perangkat sudah diketahui offline: langsung pakai profil sesi tab bila ada.
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const dariSesi = profilDariSesi('jaringan');
    if (dariSesi) return dariSesi;
  }

  try {
    const session = await getSession();
    if (!session) {
      profilMemori = null;
      hapusSemuaSesi();
      return null;
    }

    const userId = session.user.id;
    const sekarang = Date.now();
    if (profilMemori && profilMemori.userId === userId && sekarang - profilMemori.waktu < PROFIL_TTL_MS) {
      return profilMemori.data;
    }

    const supabase = await getSupabase();
    const hasil = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (hasil.error) {
      const jenis = jenisKegagalan(hasil);
      if (jenis === 'jaringan' || jenis === 'server') {
        const dariSesi = profilDariSesi(jenis);
        if (dariSesi) return dariSesi;
        throw galatTerputus(jenis, hasil.error);
      }
      throw hasil.error;
    }

    const data = hasil.data;
    // Pengguna berganti di tab yang sama: buang seluruh data sesi milik pengguna sebelumnya.
    const aktif = bacaProfilAktif();
    if (aktif && aktif.id !== userId) hapusSemuaSesi();
    simpanProfilAktif({ id: data.id, nama: data.nama, peran: data.peran });
    tandaiPulih();
    profilMemori = { userId, data, waktu: sekarang };
    return data;
  } catch (err) {
    const jenis = jenisKegagalan(err);
    if (jenis === 'jaringan' || jenis === 'server') {
      const dariSesi = profilDariSesi(jenis);
      if (dariSesi) return dariSesi;
      throw err.jenis ? err : galatTerputus(jenis, err);
    }
    throw err;
  }
}

export async function login(email, password) {
  const supabase = await getSupabase();
  const hasil = await supabase.auth.signInWithPassword({ email, password });
  if (!hasil.error) {
    // Login baru: mulai dari sesi bersih.
    hapusSemuaSesi();
    profilMemori = null;
  }
  return hasil;
}

// Peran TIDAK dikirim dari klien: database selalu membuat akun baru sebagai
// 'mahasiswa'. Akun dosen dibuat/diubah administrator.
export async function register({ nama, email, password }) {
  const supabase = await getSupabase();
  const hasil = await supabase.auth.signUp({ email, password, options: { data: { nama } } });
  if (!hasil.error) {
    hapusSemuaSesi();
    profilMemori = null;
  }
  return hasil;
}

export async function logout() {
  hapusSemuaSesi();
  profilMemori = null;
  try {
    const supabase = await getSupabase();
    await supabase.auth.signOut();
  } catch {
    // Offline: pastikan sesi lokal tetap terhapus agar tidak tersisa di perangkat.
    try { localStorage.removeItem(pengaturan.kunciSesiAuth); } catch { /* abaikan */ }
  }
  window.location.hash = '#/login';
}
