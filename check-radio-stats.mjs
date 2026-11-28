// Vérifie l'existence et le contenu des tables radio_likes / radio_views (Supabase).
import { createClient } from '@supabase/supabase-js';
const supabase = createClient('https://ivusrxkufajugvkbpcia.supabase.co', 'sb_publishable_kXVwp7N6xNtvP_iQFWD1iQ_FmA7zGbT');

const likes = await supabase.from('radio_likes').select('id', { count: 'exact', head: true });
const views = await supabase.from('radio_views').select('id', { count: 'exact', head: true });

console.log('radio_likes :', likes.error ? 'ERREUR ' + likes.error.message : 'OK, lignes=' + likes.count);
console.log('radio_views :', views.error ? 'ERREUR ' + views.error.message : 'OK, lignes=' + views.count);
