-- Table des morceaux générés par MusicGen partagés par la communauté.
create table if not exists public.musicgen_tracks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  prompt text,
  duration integer,
  audio_path text not null,
  is_public boolean not null default false,
  use_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.musicgen_tracks enable row level security;

drop policy if exists "musicgen_tracks_select" on public.musicgen_tracks;
create policy "musicgen_tracks_select" on public.musicgen_tracks
  for select using (is_public = true or auth.uid() = user_id);

drop policy if exists "musicgen_tracks_insert" on public.musicgen_tracks;
create policy "musicgen_tracks_insert" on public.musicgen_tracks
  for insert with check (auth.uid() = user_id);

drop policy if exists "musicgen_tracks_update" on public.musicgen_tracks;
create policy "musicgen_tracks_update" on public.musicgen_tracks
  for update using (auth.uid() = user_id);

drop policy if exists "musicgen_tracks_delete" on public.musicgen_tracks;
create policy "musicgen_tracks_delete" on public.musicgen_tracks
  for delete using (auth.uid() = user_id);

create or replace function public.increment_musicgen_track_use(track_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.musicgen_tracks set use_count = use_count + 1 where id = track_id;
end;
$$;
