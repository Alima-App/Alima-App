import { escapeHtml } from './utils.js';
import { teks } from './teks.js';

// ─────────────────────────────────────────
// Klasifikasi kegagalan
// ─────────────────────────────────────────
// 'jaringan' : internet putus, timeout, pustaka CDN gagal dimuat   → fallback BOLEH aktif
// 'server'   : 5xx, 408, 429 (database/server bermasalah)           → fallback BOLEH aktif
// 'izin'     : 401/403 (tidak berhak atau sesi berakhir)            → fallback TIDAK boleh aktif
// 'lainnya'  : galat lain (validasi, data tidak ada, bug)           → fallback TIDAK boleh aktif
// Hasil kosong karena RLS bukan kegagalan, jadi tidak pernah memicu fallback.

const POLA_JARINGAN =
  /failed to fetch|networkerror|network request failed|load failed|fetch failed|err_internet|timed out|timeout|aborterror|timeouterror/i;

function sedangLuring() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function jenisKegagalan(sumber) {
  if (sumber === null || sumber === undefined) return null;
  const punyaSlotError = typeof sumber === 'object' && 'error' in sumber;
  const err = punyaSlotError ? sumber.error : sumber;
  if (!err) return null;

  if (err.jenis === 'jaringan' || err.jenis === 'server') return err.jenis;

  const status = Number(sumber.status ?? err.status ?? err.statusCode ?? 0) || 0;
  if (status === 401 || status === 403) return 'izin';
  if (status >= 500 || status === 408 || status === 429) return 'server';

  if (status === 0) {
    const pesan = String(err.message ?? err);
    const nama = String(err.name ?? '');
    if (POLA_JARINGAN.test(pesan) || POLA_JARINGAN.test(nama) || nama === 'AuthRetryableFetchError') return 'jaringan';
    if (sedangLuring()) return 'jaringan';
  }
  return 'lainnya';
}

// ─────────────────────────────────────────
// Status koneksi (diperbarui oleh lapisan data)
// ─────────────────────────────────────────
const keadaan = { terputus: false, jenis: null };

export function tandaiTerputus(jenis) {
  keadaan.terputus = true;
  keadaan.jenis = jenis === 'server' ? 'server' : 'jaringan';
}

export function tandaiPulih() {
  keadaan.terputus = false;
  keadaan.jenis = null;
}

export function sedangTerputus() {
  return keadaan.terputus;
}

export function jenisTerputus() {
  return keadaan.jenis;
}

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => tandaiTerputus('jaringan'));
}

// Tombol "Coba lagi": menjalankan ulang router tanpa memuat ulang halaman
// (memuat ulang saat offline bisa membuat tab kosong).
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-aksi="coba-lagi"]') : null;
    if (el) window.dispatchEvent(new Event('hashchange'));
  });
}

// ─────────────────────────────────────────
// Tampilan (kerangka dan placeholder)
// ─────────────────────────────────────────
const GAYA = `
.fb-banner{display:flex;gap:.75rem;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:0 0 1rem;padding:.7rem .9rem;border:1px solid #e2c98b;background:#fff8e6;color:#5b4710;border-radius:var(--radius,10px);font-size:.9rem}
.fb-coba{border:1px solid currentColor;background:transparent;color:inherit;border-radius:8px;padding:.3rem .7rem;cursor:pointer;font:inherit}
.fb-kerangka{padding:1rem;margin:0 0 .75rem;border:1px dashed var(--border,#cfd8d3);border-radius:var(--radius,10px)}
.fb-garis{display:block;height:.8rem;border-radius:6px;background:#e4e9e6;margin:.45rem 0}
.fb-w60{width:60%}.fb-w35{width:35%}
.fb-sensitif{padding:.9rem 1rem;border:1px dashed var(--border,#cfd8d3);border-radius:var(--radius,10px);color:#555;background:#f6f8f7;font-size:.9rem}
`;

function suntikGaya() {
  if (typeof document === 'undefined' || document.getElementById('alima-fallback-gaya')) return;
  const el = document.createElement('style');
  el.id = 'alima-fallback-gaya';
  el.textContent = GAYA;
  document.head.appendChild(el);
}

export function alasanTeks(jenis) {
  return teks.koneksi.alasan[jenis] ?? teks.koneksi.alasan.jaringan;
}

export function formatWaktu(ms) {
  try {
    return new Date(ms).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

// info: { sumber: 'live'|'sesi'|'kosong'|'tidak-tersedia'|'galat', waktu?, jenis? }
export function bacaSaja(info) {
  return !info || info.sumber !== 'live';
}

function htmlBanner(pesan) {
  suntikGaya();
  return `<div class="fb-banner" role="status"><span>${escapeHtml(pesan)}</span><button type="button" class="fb-coba" data-aksi="coba-lagi">${escapeHtml(teks.koneksi.cobaLagi)}</button></div>`;
}

export function bannerKoneksi(info) {
  if (!info) return '';
  const alasan = alasanTeks(info.jenis);
  if (info.sumber === 'sesi') return htmlBanner(teks.koneksi.bannerSesi(alasan, formatWaktu(info.waktu)));
  if (info.sumber === 'kosong') return htmlBanner(teks.koneksi.bannerKosong(alasan));
  return '';
}

// Banner umum untuk halaman yang tidak mengambil data sendiri (mis. dashboard).
export function bannerUmum() {
  if (!keadaan.terputus) return '';
  return htmlBanner(teks.koneksi.bannerUmum(alasanTeks(keadaan.jenis)));
}

export function kerangkaDaftar(jumlah = 3) {
  suntikGaya();
  const satu = '<div class="fb-kerangka" aria-hidden="true"><span class="fb-garis fb-w60"></span><span class="fb-garis fb-w35"></span></div>';
  return satu.repeat(jumlah);
}

export function placeholderSensitif(jenis) {
  suntikGaya();
  return `<div class="fb-sensitif" role="status">${escapeHtml(teks.koneksi.sensitif(alasanTeks(jenis)))}</div>`;
}
