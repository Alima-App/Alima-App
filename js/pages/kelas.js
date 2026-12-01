import { getProfile } from '../auth.js';
import { escapeHtml, formatTanggal } from '../utils.js';
import { teks } from '../teks.js';
import { bannerKoneksi, kerangkaDaftar, placeholderSensitif, bacaSaja } from '../koneksi.js';
import {
  ambilDaftarKelas, ambilAnggotaKelas, buatKelas, hapusKelas, gabungKelas, keluarkanAnggota
} from '../data.js';

// Atribut untuk tombol yang dinonaktifkan saat koneksi terbatas (mode baca saja).
function mati(baca) {
  return baca ? ` disabled title="${escapeHtml(teks.koneksi.bacaSaja)}"` : '';
}

export async function renderKelas(container) {
  const profile = await getProfile();
  container.innerHTML = `<div class="page-wrap"><p class="loading">Memuat...</p></div>`;

  if (profile.peran === 'dosen') {
    await renderKelasDosen(container, profile);
  } else {
    await renderKelasMahasiswa(container, profile);
  }
}

// ─────────────────────────────────────────
// DOSEN
// ─────────────────────────────────────────
async function renderKelasDosen(container, profile) {
  const hasil = await ambilDaftarKelas(profile);
  if (hasil.sumber === 'galat') { showError(container, hasil.error.message); return; }

  const kelasList = hasil.data || [];
  const baca = bacaSaja(hasil);

  let daftar;
  if (hasil.sumber === 'kosong') daftar = kerangkaDaftar();
  else if (kelasList.length === 0) daftar = `<div class="empty-state">Belum ada kelas. Klik "Buat Kelas" untuk mulai.</div>`;
  else daftar = kelasList.map((k) => kartuKelasDosen(k, baca)).join('');

  container.innerHTML = `
    <div class="page-wrap">
      <div class="page-header">
        <div>
          <a href="#/dashboard-dosen" class="back-link">← Dashboard</a>
          <h2>Kelas Saya</h2>
        </div>
        <button class="btn-primary" id="btn-buat-kelas"${mati(baca)}>+ Buat Kelas</button>
      </div>
      ${bannerKoneksi(hasil)}

      <div id="form-buat-kelas" class="card form-card" style="display:none">
        <h3>Buat Kelas Baru</h3>
        <div class="input-group">
          <label>Nama Kelas</label>
          <input type="text" id="input-nama-kelas" placeholder="cth: Bahasa Arab Dasar A" />
        </div>
        <p class="hint">Kode kelas akan dibuat otomatis.</p>
        <div class="form-actions">
          <button class="btn-primary" id="btn-simpan-kelas">Simpan</button>
          <button class="btn-ghost" id="btn-batal-kelas">Batal</button>
        </div>
        <p class="error-msg" id="err-kelas"></p>
      </div>

      <div id="daftar-kelas">${daftar}</div>
    </div>
  `;

  document.getElementById('btn-buat-kelas').addEventListener('click', () => {
    const form = document.getElementById('form-buat-kelas');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('btn-batal-kelas').addEventListener('click', () => {
    document.getElementById('form-buat-kelas').style.display = 'none';
  });

  document.getElementById('btn-simpan-kelas').addEventListener('click', async () => {
    const nama = document.getElementById('input-nama-kelas').value.trim();
    const errEl = document.getElementById('err-kelas');
    const btn = document.getElementById('btn-simpan-kelas');
    if (!nama) { errEl.textContent = 'Nama kelas tidak boleh kosong.'; return; }

    btn.disabled = true;
    btn.textContent = 'Menyimpan...';
    errEl.textContent = '';

    const { error } = await buatKelas(profile, nama);
    if (error) {
      errEl.textContent = error.message;
      btn.disabled = false;
      btn.textContent = 'Simpan';
      return;
    }

    // Render ulang langsung: mengubah hash ke nilai yang sama tidak memicu hashchange.
    await renderKelas(container);
  });

  document.getElementById('daftar-kelas').addEventListener('click', async (e) => {
    const tombol = e.target.closest('button');
    if (!tombol) return;
    const kelasId = e.target.closest('[data-kelas-id]')?.dataset.kelasId;
    if (!kelasId) return;

    if (tombol.classList.contains('btn-lihat-anggota')) {
      if (baca) return;
      await tampilAnggota(profile, kelasId);
    }

    if (tombol.classList.contains('btn-hapus-kelas')) {
      if (baca) return;
      if (!confirm('Hapus kelas ini? Semua data di dalamnya akan ikut terhapus.')) return;
      tombol.disabled = true;

      const { error } = await hapusKelas(profile, kelasId);
      if (error) {
        alert('Gagal menghapus kelas: ' + error.message);
        tombol.disabled = false;
        return;
      }
      await renderKelas(container);
    }

    if (tombol.classList.contains('btn-salin-kode')) {
      const kode = tombol.dataset.kode;
      try {
        await navigator.clipboard.writeText(kode);
        tombol.textContent = 'Tersalin!';
        setTimeout(() => { tombol.textContent = 'Salin Kode'; }, 1500);
      } catch {
        alert('Tidak dapat menyalin otomatis. Kode kelas: ' + kode);
      }
    }
  });
}

function kartuKelasDosen(k, baca) {
  return `
    <div class="card kelas-card" data-kelas-id="${escapeHtml(k.id)}">
      <div class="kelas-info">
        <h3>${escapeHtml(k.nama)}</h3>
        <div class="kode-wrap">
          <span class="kode-label">Kode:</span>
          <code class="kode">${escapeHtml(k.kode)}</code>
          <button class="btn-ghost btn-sm btn-salin-kode" data-kode="${escapeHtml(k.kode)}">Salin Kode</button>
        </div>
        <p class="muted">Dibuat ${formatTanggal(k.created_at)}</p>
      </div>
      <div class="kelas-actions">
        <button class="btn-secondary btn-sm btn-lihat-anggota"${mati(baca)}>Lihat Anggota</button>
        <button class="btn-danger btn-sm btn-hapus-kelas"${mati(baca)}>Hapus</button>
      </div>
    </div>
  `;
}

// Daftar anggota berisi nama dan email orang lain (SENSITIF): tidak pernah di-cache.
// Saat internet/database bermasalah, yang tampil hanya placeholder.
async function tampilAnggota(profile, kelasId) {
  const hasil = await ambilAnggotaKelas(profile, kelasId);
  if (hasil.sumber === 'galat') { alert('Gagal memuat anggota: ' + hasil.error.message); return; }

  let judul = 'Daftar Anggota';
  let isi;

  if (hasil.sumber !== 'live') {
    isi = placeholderSensitif(hasil.jenis);
  } else {
    const data = hasil.data || [];
    judul = `Daftar Anggota (${data.length} mahasiswa)`;
    // Nama mahasiswa dapat diubah oleh mahasiswa sendiri, jadi WAJIB di-escape.
    isi = data.length === 0
      ? '<p class="muted">Belum ada mahasiswa yang bergabung.</p>'
      : `<table class="tabel-anggota">
          <thead><tr><th>Nama</th><th>Email</th><th>Bergabung</th><th></th></tr></thead>
          <tbody>
            ${data.map((a) => `
              <tr>
                <td>${escapeHtml(a.profiles?.nama ?? '-')}</td>
                <td>${escapeHtml(a.profiles?.email ?? '-')}</td>
                <td>${formatTanggal(a.joined_at)}</td>
                <td><button class="btn-danger btn-sm btn-keluarkan"
                  data-kelas-id="${escapeHtml(kelasId)}"
                  data-mahasiswa-id="${escapeHtml(a.mahasiswa_id)}">Keluarkan</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>`;
  }

  let modal = document.getElementById('modal-anggota');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-anggota';
    modal.className = 'modal-overlay';
    document.body.appendChild(modal);
  }

  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3>${escapeHtml(judul)}</h3>
        <button id="btn-tutup-modal">✕</button>
      </div>
      <div class="modal-body">${isi}</div>
    </div>
  `;
  modal.style.display = 'flex';

  document.getElementById('btn-tutup-modal').addEventListener('click', () => {
    modal.style.display = 'none';
  });

  modal.querySelectorAll('.btn-keluarkan').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Keluarkan mahasiswa ini dari kelas?')) return;
      const { error } = await keluarkanAnggota(btn.dataset.kelasId, btn.dataset.mahasiswaId);
      if (error) { alert('Gagal mengeluarkan anggota: ' + error.message); return; }
      modal.style.display = 'none';
      await tampilAnggota(profile, kelasId);
    });
  });
}

// ─────────────────────────────────────────
// MAHASISWA
// ─────────────────────────────────────────
async function renderKelasMahasiswa(container, profile) {
  const hasil = await ambilDaftarKelas(profile);
  if (hasil.sumber === 'galat') { showError(container, hasil.error.message); return; }

  const kelasList = hasil.data || [];
  const baca = bacaSaja(hasil);

  let daftar;
  if (hasil.sumber === 'kosong') daftar = kerangkaDaftar();
  else if (kelasList.length === 0) daftar = `<div class="empty-state">Belum bergabung ke kelas apapun. Minta kode kelas ke dosen.</div>`;
  else daftar = kelasList.map((k) => kartuKelasMahasiswa(k)).join('');

  container.innerHTML = `
    <div class="page-wrap">
      <div class="page-header">
        <div>
          <a href="#/dashboard-mahasiswa" class="back-link">← Dashboard</a>
          <h2>Kelas Saya</h2>
        </div>
        <button class="btn-primary" id="btn-gabung-kelas"${mati(baca)}>+ Gabung Kelas</button>
      </div>
      ${bannerKoneksi(hasil)}

      <div id="form-gabung-kelas" class="card form-card" style="display:none">
        <h3>Gabung dengan Kode Kelas</h3>
        <div class="input-group">
          <label>Kode Kelas</label>
          <input type="text" id="input-kode-kelas" placeholder="cth: AB1C2D"
            maxlength="6" style="text-transform:uppercase;letter-spacing:.15em" />
        </div>
        <div class="form-actions">
          <button class="btn-primary" id="btn-simpan-gabung">Gabung</button>
          <button class="btn-ghost" id="btn-batal-gabung">Batal</button>
        </div>
        <p class="error-msg" id="err-gabung"></p>
      </div>

      <div id="daftar-kelas">${daftar}</div>
    </div>
  `;

  document.getElementById('btn-gabung-kelas').addEventListener('click', () => {
    const form = document.getElementById('form-gabung-kelas');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('btn-batal-gabung').addEventListener('click', () => {
    document.getElementById('form-gabung-kelas').style.display = 'none';
  });

  document.getElementById('btn-simpan-gabung').addEventListener('click', async () => {
    const kode = document.getElementById('input-kode-kelas').value.trim().toUpperCase();
    const errEl = document.getElementById('err-gabung');
    const btn = document.getElementById('btn-simpan-gabung');
    if (!kode) { errEl.textContent = 'Masukkan kode kelas.'; return; }
    if (!/^[A-Z0-9]{6}$/.test(kode)) { errEl.textContent = 'Kode kelas harus 6 karakter huruf atau angka.'; return; }

    btn.disabled = true;
    btn.textContent = 'Menggabungkan...';
    errEl.textContent = '';

    const { error } = await gabungKelas(profile, kode);
    if (error) {
      errEl.textContent = error.message;
      btn.disabled = false;
      btn.textContent = 'Gabung';
      return;
    }

    await renderKelas(container);
  });
}

function kartuKelasMahasiswa(k) {
  const tanggalGabung = k.anggota_kelas?.[0]?.joined_at ?? k.created_at;
  return `
    <div class="card kelas-card" data-kelas-id="${escapeHtml(k.id)}">
      <div class="kelas-info">
        <h3>${escapeHtml(k.nama)}</h3>
        <p class="muted">Bergabung ${formatTanggal(tanggalGabung)}</p>
      </div>
      <div class="kelas-actions">
        <a href="#/materi?kelas=${encodeURIComponent(k.id)}" class="btn-secondary btn-sm">Materi</a>
        <a href="#/tugas?kelas=${encodeURIComponent(k.id)}" class="btn-secondary btn-sm">Tugas</a>
      </div>
    </div>
  `;
}

function showError(container, msg) {
  container.innerHTML = `<div class="page-wrap"><p class="error-msg">${escapeHtml(msg)}</p></div>`;
}
