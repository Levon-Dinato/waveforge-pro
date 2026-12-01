-- Permet au script serveur count-plays.mjs (clé anon, sans auth.uid()) de mettre
-- à jour les compteurs d'auditeurs + le titre courant, malgré les RLS sur profiles
-- (la politique UPDATE exige auth.uid() = id, donc un PATCH anon ne mettait rien à jour).
create or replace function public.update_radio_stream_stats(
  p_radio_id uuid,
  p_listeners integer,
  p_title text
)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  update public.profiles
     set radio_current_listeners = coalesce(p_listeners, 0),
         radio_current_title = p_title
   where id = p_radio_id;
end;
$function$;

grant execute on function public.update_radio_stream_stats(p_radio_id uuid, p_listeners integer, p_title text) to anon, authenticated;
