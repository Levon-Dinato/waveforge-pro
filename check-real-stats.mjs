import { createClient } from '@supabase/supabase-js';
const s = createClient('https://ivusrxkufajugvkbpcia.supabase.co', 'sb_publishable_kXVwp7N6xNtvP_iQFWD1iQ_FmA7zGbT');
const id = '3f0825ef-37b3-40d8-906a-fee72dd74bbe';

const pv = await s.from('page_views').select('id', { count: 'exact', head: true }).eq('profile_id', id);
const tp = await s.from('track_plays').select('id', { count: 'exact', head: true }).eq('profile_id', id);
const fl = await s.from('follows').select('id', { count: 'exact', head: true }).eq('following_id', id);

console.log('page_views:', pv.error ? pv.error.message : pv.count);
console.log('track_plays:', tp.error ? tp.error.message : tp.count);
console.log('follows:', fl.error ? fl.error.message : fl.count);
