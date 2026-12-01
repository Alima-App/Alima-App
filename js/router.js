import { getProfile, adaSesiTersimpan } from './auth.js';
import { jenisKegagalan } from './koneksi.js';
import { teks } from './teks.js';
import { escapeHtml } from './utils.js';

const app = document.getElementById('app');
let navigating = false;
// Navigasi yang masuk saat navigasi lain masih berjalan diantrikan (bukan dibuang),
// supaya klik cepat tidak meninggalkan halaman lama di layar.
let pending = false;

export async function navigate() {
  if (navigating) { pending = true; return; }
  navigating = true;
  try {
    const hash = location.hash || '#/login';
    const halamanAuth = hash === '#/login' || hash === '#/' || hash === '#/daftar';

    // Belum ada sesi tersimpan: tampilkan login/daftar langsung dari teks lokal,
    // tanpa memuat pustaka Supabase dan tanpa jaringan.
    if (halamanAuth && !adaSesiTersimpan()) {
      await tampilkanLogin(hash === '#/daftar');
      return;
    }

    const profile = await getProfile();

    if (halamanAuth) {
      if (profile) {
        location.hash = profile.peran === 'dosen' ? '#/dashboard-dosen' : '#/dashboard-mahasiswa';
        return;
      }
      await tampilkanLogin(hash === '#/daftar');
      return;
    }

    if (!profile) { location.hash = '#/login'; return; }

    if (hash.startsWith('#/dashboard')) {
      const page = await import('./pages/dashboard-production.js');
      page.renderDashboardProduction(app, profile);
      return;
    }

    if (hash.startsWith('#/kelas')) {
      const page = await import('./pages/kelas.js');
      await page.renderKelas(app);
      return;
    }

    if (hash.startsWith('#/materi')) {
      const page = await import('./pages/materi.js');
      await page.renderMateri(app);
      return;
    }

    showPlaceholder();
  } catch (error) {
    const jenis = jenisKegagalan(error);
    if (jenis === 'jaringan' || jenis === 'server') tampilkanTerputus();
    else tampilkanError(error);
  } finally {
    navigating = false;
    if (pending) { pending = false; navigate(); }
  }
}

async function tampilkanLogin(isDaftar) {
  const { renderLogin } = await import('./pages/login-production.js');
  renderLogin(app, isDaftar);
}

function tampilkanTerputus() {
  app.innerHTML = `<main class="preview-page"><div class="preview-card"><h1>${escapeHtml(teks.koneksi.judulTerputus)}</h1><p>${escapeHtml(teks.koneksi.isiTerputus)}</p><button class="login-submit" type="button" data-aksi="coba-lagi">${escapeHtml(teks.koneksi.cobaLagi)}</button></div></main>`;
}

function tampilkanError(error) {
  app.innerHTML = `<main class="preview-page"><div class="preview-card"><h1>${escapeHtml(teks.umum.judulError)}</h1><p>${escapeHtml((error && error.message) || error)}</p><button class="login-submit" type="button" data-aksi="coba-lagi">${escapeHtml(teks.koneksi.cobaLagi)}</button></div></main>`;
}

function showPlaceholder() {
  app.innerHTML = `<main class="preview-page"><a href="#/dashboard">${escapeHtml(teks.umum.kembaliDashboard)}</a><div class="preview-card"><span class="eyebrow">${escapeHtml(teks.umum.segera)}</span><h1>${escapeHtml(teks.umum.fiturDisiapkan)}</h1><p>${escapeHtml(teks.umum.belumTersedia)}</p></div></main>`;
}

window.addEventListener('hashchange', navigate);
