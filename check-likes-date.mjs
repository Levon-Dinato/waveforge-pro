import { createClient } from '@supabase/supabase-js';
const s = createClient('https://ivusrxkufajugvkbpcia.supabase.co', 'sb_publishable_kXVwp7N6xNtvP_iQFWD1iQ_FmA7zGbT');

const r = await s.from('likes').select('track_id, created_at').limit(3);
if (r.error) {
  console.log('ERREUR (created_at absent ?) :', r.error.message);
} else {
  console.log('likes (3 premiers) :', JSON.stringify(r.data));
}
