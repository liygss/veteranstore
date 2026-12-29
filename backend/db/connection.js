import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ quiet: true });

for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']) {
  if (!process.env[key]) throw new Error(`Environment variable ${key} belum diisi`);
}

// Service role: melewati RLS. Jangan pernah dipakai untuk signIn, karena sesi user
// akan tersimpan di client ini dan query berikutnya berjalan sebagai user itu.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

export default supabase;
