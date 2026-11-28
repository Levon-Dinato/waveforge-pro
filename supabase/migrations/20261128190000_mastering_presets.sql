-- Table des presets de mastering ELEKTRAQ (sauvegarde cloud + partage communautaire).
create table if not exists public.mastering_presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  name text not null,
  preset_id text not null,
  intensity integer not null default 50,
  gain integer not null default 50,
  width integer not null default 50,
  dyn integer not null default 50,
  eq jsonb not null default '{}',
  is_public boolean not null default false,
  use_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.mastering_presets enable row level security;

-- Lecture : les presets publics sont visibles par tous ; les privés uniquement par leur auteur.
drop policy if exists "mastering_presets_select" on public.mastering_presets;
create policy "mastering_presets_select" on public.mastering_presets
  for select using (is_public = true or auth.uid() = user_id);

-- Insertion : un utilisateur connecté crée ses propres presets.
drop policy if exists "mastering_presets_insert" on public.mastering_presets;
create policy "mastering_presets_insert" on public.mastering_presets
  for insert with check (auth.uid() = user_id);

-- Mise à jour (ex: incrément use_count, toggle public) : uniquement son auteur.
drop policy if exists "mastering_presets_update" on public.mastering_presets;
create policy "mastering_presets_update" on public.mastering_presets
  for update using (auth.uid() = user_id);

-- Suppression : uniquement son auteur.
drop policy if exists "mastering_presets_delete" on public.mastering_presets;
create policy "mastering_presets_delete" on public.mastering_presets
  for delete using (auth.uid() = user_id);

-- Incrémente le compteur d'utilisation (accessible à tous les utilisateurs connectés).
create or replace function public.increment_mastering_preset_use(preset_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.mastering_presets set use_count = use_count + 1 where id = preset_id;
end;
$$;

