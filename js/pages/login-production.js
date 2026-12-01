import { login, register } from '../auth.js';
import { jenisKegagalan } from '../koneksi.js';
import { teks } from '../teks.js';
import { escapeHtml } from '../utils.js';

// Halaman ini dirender seluruhnya dari teks lokal (js/teks.js): tampil tanpa Supabase dan tanpa internet.
// Pustaka Supabase baru dimuat saat tombol kirim ditekan.
function pesanGagal(err) {
  const jenis = jenisKegagalan(err);
  if (jenis === 'jaringan') return teks.login.gagalJaringan;
  if (jenis === 'server') return teks.login.gagalServer;
  return (err && err.message) || teks.login.gagalUmum;
}

export function renderLogin(container, isDaftar = false) {
  const t = teks.login;
  // Pendaftaran publik selalu menghasilkan akun mahasiswa (ditegakkan database).
  container.innerHTML = `
    <main class="auth-wrap"><section class="auth-box">
      <div class="auth-logo">${escapeHtml(teks.aplikasi.nama)}</div><p>${escapeHtml(teks.aplikasi.deskripsi)}</p>
      <div class="auth-tabs"><button type="button" id="tab-masuk" class="${!isDaftar ? 'active' : ''}">${escapeHtml(t.tabMasuk)}</button><button type="button" id="tab-daftar" class="${isDaftar ? 'active' : ''}">${escapeHtml(t.tabDaftar)}</button></div>
      <form id="form-auth">
        <div id="field-nama" style="display:${isDaftar ? 'block' : 'none'}"><label for="input-nama">${escapeHtml(t.namaLengkap)}</label><input id="input-nama" autocomplete="name" /></div>
        <label for="input-email">${escapeHtml(t.email)}</label><input id="input-email" type="email" autocomplete="email" required />
        <label for="input-password">${escapeHtml(t.password)}</label><input id="input-password" type="password" autocomplete="${isDaftar ? 'new-password' : 'current-password'}" minlength="6" required />
        <p class="hint" style="display:${isDaftar ? 'block' : 'none'}">${escapeHtml(t.catatanDaftar)}</p>
        <p id="auth-error" class="error-msg" role="alert"></p><button class="login-submit" id="btn-submit" type="submit">${escapeHtml(isDaftar ? t.tombolDaftar : t.tombolMasuk)}</button>
      </form><p class="login-footnote">${escapeHtml(t.catatanBawah)}</p>
    </section></main>`;

  container.querySelector('#tab-masuk').addEventListener('click', () => { location.hash = '#/login'; });
  container.querySelector('#tab-daftar').addEventListener('click', () => { location.hash = '#/daftar'; });

  container.querySelector('#form-auth').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#btn-submit');
    const errorEl = container.querySelector('#auth-error');
    btn.disabled = true;
    errorEl.textContent = t.memproses;
    const email = container.querySelector('#input-email').value.trim();
    const password = container.querySelector('#input-password').value;
    try {
      const hasil = isDaftar
        ? await register({ nama: container.querySelector('#input-nama').value.trim(), email, password })
        : await login(email, password);
      if (hasil.error) throw hasil.error;
      if (isDaftar && !(hasil.data && hasil.data.session)) {
        errorEl.textContent = t.daftarButuhKonfirmasi;
        btn.disabled = false;
        return;
      }
      location.hash = '#/dashboard';
    } catch (err) {
      errorEl.textContent = pesanGagal(err);
      btn.disabled = false;
    }
  });
}
