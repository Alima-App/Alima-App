// Cache data terakhir untuk SESI TAB ini (sessionStorage).
//
// - Hilang otomatis saat tab ditutup; dihapus manual saat logout atau saat pengguna berganti.
// - Kunci selalu memuat id pengguna, jadi data satu pengguna tidak terbaca pengguna lain.
// - Hanya data NON-SENSITIF yang boleh disimpan (daftar kelas, daftar materi).
//   JANGAN simpan: nilai, jawaban, kunci jawaban, signed URL, daftar anggota (nama/email orang lain).
// - Penyimpanan hanya berfungsi sebagai fallback saat internet/Supabase tidak tersedia.

const AWALAN = 'alima:sesi:';
const KUNCI_AKTIF = `${AWALAN}aktif`;
const BATAS_ITEM = 500000; // karakter per item
const PERAN_VALID = ['dosen', 'mahasiswa'];

function penyimpanan() {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

export function simpanSesi(userId, kunci, data) {
  const s = penyimpanan();
  if (!s || !userId) return false;
  try {
    const isi = JSON.stringify({ data, waktu: Date.now() });
    if (isi.length > BATAS_ITEM) return false;
    s.setItem(`${AWALAN}${userId}:${kunci}`, isi);
    return true;
  } catch {
    return false;
  }
}

export function bacaSesi(userId, kunci) {
  const s = penyimpanan();
  if (!s || !userId) return null;
  try {
    const mentah = s.getItem(`${AWALAN}${userId}:${kunci}`);
    if (!mentah) return null;
    const item = JSON.parse(mentah);
    if (!item || typeof item.waktu !== 'number' || !('data' in item)) return null;
    return { data: item.data, waktu: item.waktu };
  } catch {
    return null;
  }
}

export function hapusKunciSesi(userId, kunci) {
  const s = penyimpanan();
  if (!s || !userId) return;
  try { s.removeItem(`${AWALAN}${userId}:${kunci}`); } catch { /* abaikan */ }
}

export function hapusSemuaSesi() {
  const s = penyimpanan();
  if (!s) return;
  try {
    for (let i = s.length - 1; i >= 0; i--) {
      const kunci = s.key(i);
      if (kunci && kunci.startsWith(AWALAN)) s.removeItem(kunci);
    }
  } catch { /* abaikan */ }
}

// Penunjuk profil sesi aktif: dipakai hanya untuk menampilkan antarmuka saat offline.
// Hanya berisi id, nama, dan peran milik pengguna sendiri (tanpa email).
export function simpanProfilAktif(profil) {
  const s = penyimpanan();
  if (!s || !profil) return;
  try {
    s.setItem(KUNCI_AKTIF, JSON.stringify({ id: profil.id, nama: profil.nama ?? '', peran: profil.peran }));
  } catch { /* abaikan */ }
}

export function bacaProfilAktif() {
  const s = penyimpanan();
  if (!s) return null;
  try {
    const mentah = s.getItem(KUNCI_AKTIF);
    if (!mentah) return null;
    const p = JSON.parse(mentah);
    if (!p || typeof p.id !== 'string' || !PERAN_VALID.includes(p.peran)) return null;
    return { id: p.id, nama: typeof p.nama === 'string' ? p.nama : '', peran: p.peran };
  } catch {
    return null;
  }
}
