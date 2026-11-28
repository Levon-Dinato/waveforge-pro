import { createClient } from '@supabase/supabase-js';
const s = createClient('https://ivusrxkufajugvkbpcia.supabase.co', 'sb_publishable_kXVwp7N6xNtvP_iQFWD1iQ_FmA7zGbT');
const id = '3f0825ef-37b3-40d8-906a-fee72dd74bbe';

const tr = await s.from('tracks').select('likes_count, plays').eq('user_id', id);
let likes = 0, plays = 0, count = 0;
if (tr.data) {
  count = tr.data.length;
  tr.data.forEach((t) => { likes += Number(t.likes_count) || 0; plays += Number(t.plays) || 0; });
}
console.log('tracks count:', count);
console.log('total likes_count (titres):', likes);
console.log('total plays (titres):', plays);
