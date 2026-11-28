import { createClient } from '@supabase/supabase-js';
const s = createClient('https://ivusrxkufajugvkbpcia.supabase.co', 'sb_publishable_kXVwp7N6xNtvP_iQFWD1iQ_FmA7zGbT');

const r = await s.from('tracks').select('id, title, plays, previous_rank').order('plays', { ascending: false }).limit(5);
if (r.error) {
  console.log('ERREUR (colonne previous_rank absente ?) :', r.error.message);
} else {
  console.log('Top 5 (plays):');
  (r.data || []).forEach(t => console.log(`${t.plays} plays | prev_rank=${t.previous_rank} | ${t.title}`));
}
