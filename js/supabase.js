// Pintu masuk klien Supabase. Pustaka dimuat malas; gunakan: const supabase = await getSupabase();
// Halaman sebaiknya memakai js/data.js, bukan memanggil Supabase langsung.
export { getSupabase } from './providers/supabase-client.js';
