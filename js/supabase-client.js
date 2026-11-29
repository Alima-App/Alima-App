import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
import { deployment } from '../deployment-config.js';

// Gagal tertutup: tanpa konfigurasi lengkap, aplikasi berhenti dengan pesan jelas
// dan tidak beralih ke data lain.
if (!deployment.supabaseUrl || !deployment.supabaseAnonKey) {
  throw new Error('Konfigurasi Supabase belum lengkap. Periksa js/deployment-config.js.');
}

// Hanya publishable/anon key yang boleh ada di sini. Jangan pernah memakai service-role/secret key.
export const supabase = createClient(deployment.supabaseUrl, deployment.supabaseAnonKey);
