-- Table des mélodies (notes MIDI transcrites) partagées par la communauté sur le Studio ELEKTRAQ.
create table if not exists public.studio_melodies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  bpm integer not null default 120,
  notes jsonb not null default '[]',
  is_public boolean not null default false,
  use_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.studio_melodies enable row level security;

drop policy if exists "studio_melodies_select" on public.studio_melodies;
create policy "studio_melodies_select" on public.studio_melodies
  for select using (is_public = true or auth.uid() = user_id);

drop policy if exists "studio_melodies_insert" on public.studio_melodies;
create policy "studio_melodies_insert" on public.studio_melodies
  for insert with check (auth.uid() = user_id);

drop policy if exists "studio_melodies_update" on public.studio_melodies;
create policy "studio_melodies_update" on public.studio_melodies
  for update using (auth.uid() = user_id);

drop policy if exists "studio_melodies_delete" on public.studio_melodies;
create policy "studio_melodies_delete" on public.studio_melodies
  for delete using (auth.uid() = user_id);

-- Incrémente le compteur d'utilisation (accessible à tous les utilisateurs connectés).
create or replace function public.increment_studio_melody_use(melody_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.studio_melodies set use_count = use_count + 1 where id = melody_id;
end;
$$;
