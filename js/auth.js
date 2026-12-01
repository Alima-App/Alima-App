// Branch live: autentikasi selalu memakai Supabase. Tidak ada provider demo.
// Modul ini ringan: pustaka Supabase baru dimuat saat benar-benar dibutuhkan.
export { getSession, getProfile, login, register, logout, adaSesiTersimpan } from './providers/supabase-auth.js';
