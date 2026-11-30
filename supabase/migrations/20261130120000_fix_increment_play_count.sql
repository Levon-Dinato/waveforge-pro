-- Fix: le compteur de lectures (plays) échouait pour les titres sans user_id
-- (titres "promo" importés par le radar, ~96% du catalogue).
-- Erreur : "null value in column "profile_id" of relation "track_plays"
-- violates not-null constraint".
-- Cause : la fonction insérait profile_id = tracks.user_id (NULL) dans track_plays.
-- Correction : ne journaliser l'écoute dans track_plays que si le titre a un artiste.

create or replace function public.increment_play_count(track_id_param uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
declare
  v_user_id uuid;
begin
  -- 1. Incrémente TOUJOURS le compteur global de lectures
  update public.tracks
     set plays = coalesce(plays, 0) + 1
   where id = track_id_param;

  -- 2. Journalise l'écoute uniquement si le titre a un propriétaire
  select user_id into v_user_id from public.tracks where id = track_id_param;

  if v_user_id is not null then
    insert into public.track_plays (track_id, profile_id)
    values (track_id_param, v_user_id);
  end if;
end;
$function$;

-- S'assurer que les clients anon/authentifiés peuvent toujours appeler la fonction
grant execute on function public.increment_play_count(track_id_param uuid) to anon, authenticated;
