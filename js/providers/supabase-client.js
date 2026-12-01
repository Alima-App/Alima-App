import { deployment } from '../deployment-config.js';
import { pengaturan } from '../pengaturan.js';

// Pustaka Supabase dimuat MALAS (saat pertama kali dibutuhkan), bukan saat aplikasi dibuka.
// Dengan begitu halaman login dan daftar tampil walau CDN atau internet tidak tersedia.

const URL_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
let klienPromise = null;

function galatJaringan(pesan, asal) {
  const err = new Error(pesan);
  err.jenis = 'jaringan';
  if (asal) err.cause = asal;
  return err;
}

function periksaKonfigurasi() {
  // Gagal tertutup: tanpa konfigurasi lengkap, aplikasi berhenti dengan pesan jelas.
  if (!deployment.supabaseUrl || !deployment.supabaseAnonKey) {
    throw new Error('Konfigurasi Supabase belum lengkap. Periksa js/deployment-config.js.');
  }
}

function dalamBatas(promise, ms, pesan) {
  let timer;
  const batas = new Promise((_, tolak) => {
    timer = setTimeout(() => tolak(galatJaringan(pesan)), ms);
  });
  return Promise.race([promise, batas]).finally(() => clearTimeout(timer));
}

function fetchDenganBatas(input, init = {}) {
  if (init.signal || typeof AbortSignal === 'undefined' || typeof AbortSignal.timeout !== 'function') {
    return fetch(input, init);
  }
  const alamat = typeof input === 'string' ? input : (input && input.url) || '';
  const batas = alamat.includes('/storage/v1/') ? pengaturan.timeoutUnggahMs : pengaturan.timeoutRequestMs;
  return fetch(input, { ...init, signal: AbortSignal.timeout(batas) });
}

export function getSupabase() {
  if (!klienPromise) {
    klienPromise = (async () => {
      periksaKonfigurasi();

      let modul;
      try {
        modul = await dalamBatas(import(URL_SDK), pengaturan.timeoutSdkMs, 'Pustaka Supabase tidak dapat dimuat (timeout).');
      } catch (err) {
        if (err && err.jenis) throw err;
        throw galatJaringan('Pustaka Supabase tidak dapat dimuat.', err);
      }

      // Hanya publishable/anon key yang boleh ada di sini. Jangan pernah memakai service-role/secret key.
      return modul.createClient(deployment.supabaseUrl, deployment.supabaseAnonKey, {
        auth: { storageKey: pengaturan.kunciSesiAuth },
        global: { fetch: fetchDenganBatas }
      });
    })().catch((err) => {
      klienPromise = null; // izinkan percobaan ulang
      throw err;
    });
  }
  return klienPromise;
}
