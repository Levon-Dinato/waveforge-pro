import { createClient } from '@supabase/supabase-js';
const s = createClient('https://ivusrxkufajugvkbpcia.supabase.co', 'sb_publishable_kXVwp7N6xNtvP_iQFWD1iQ_FmA7zGbT');

// Titre SANS user_id (le cas qui plantait avant)
const id = 'b7a517b0-7cf3-400c-8a7c-31dda4228f62';
const before = await s.from('tracks').select('plays, downloads').eq('id', id).single();
console.log('avant', JSON.stringify(before.data));

const rp = await s.rpc('increment_play_count', { track_id_param: id });
console.log('increment_play_count =>', rp.error ? 'ERROR: ' + rp.error.message : 'OK');

const after = await s.from('tracks').select('plays, downloads').eq('id', id).single();
console.log('après', JSON.stringify(after.data));
