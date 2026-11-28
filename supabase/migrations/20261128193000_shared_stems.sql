-- Table des séparations de stems partagées par la communauté.
create table if not exists public.shared_stems (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  vocals_path text,
  instrumental_path text,
  is_public boolean not null default false,
  use_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.shared_stems enable row level security;

drop policy if exists "shared_stems_select" on public.shared_stems;
create policy "shared_stems_select" on public.shared_stems
  for select using (is_public = true or auth.uid() = user_id);

drop policy if exists "shared_stems_insert" on public.shared_stems;
create policy "shared_stems_insert" on public.shared_stems
  for insert with check (auth.uid() = user_id);

drop policy if exists "shared_stems_update" on public.shared_stems;
create policy "shared_stems_update" on public.shared_stems
  for update using (auth.uid() = user_id);

drop policy if exists "shared_stems_delete" on public.shared_stems;
create policy "shared_stems_delete" on public.shared_stems
  for delete using (auth.uid() = user_id);

create or replace function public.increment_shared_stem_use(stem_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.shared_stems set use_count = use_count + 1 where id = stem_id;
end;
$$;
