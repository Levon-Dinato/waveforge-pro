import { createClient } from '@supabase/supabase-js';
const s = createClient('https://ivusrxkufajugvkbpcia.supabase.co', 'sb_publishable_kXVwp7N6xNtvP_iQFWD1iQ_FmA7zGbT');
const r = await s.from('tv_videos').select('*').order('created_at', { ascending: true });
if (r.error) {
  console.log('ERREUR :', r.error.message);
} else {
  console.log('Vidéos TV (' + (r.data?.length || 0) + ') :');
  (r.data || []).forEach(v => console.log(`- ${v.title} | ${v.video_url}`));
}
