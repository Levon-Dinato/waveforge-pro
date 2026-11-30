-- Gestion du programme TV + pubs (comme les jingles radio)
alter table public.tv_videos add column if not exists is_ad boolean not null default false;
alter table public.tv_videos add column if not exists position integer not null default 0;

-- Réglages de la TV (une seule ligne)
create table if not exists public.tv_settings (
  id boolean primary key default true,
  ad_interval_minutes integer not null default 30,
  constraint tv_settings_single_row check (id)
);

alter table public.tv_settings enable row level security;
drop policy if exists "tv_settings_select" on public.tv_settings;
create policy "tv_settings_select" on public.tv_settings for select using (true);
drop policy if exists "tv_settings_insert" on public.tv_settings;
create policy "tv_settings_insert" on public.tv_settings for insert with check (auth.uid() is not null);
drop policy if exists "tv_settings_update" on public.tv_settings;
create policy "tv_settings_update" on public.tv_settings for update using (auth.uid() is not null);

insert into public.tv_settings (id, ad_interval_minutes)
values (true, 30)
on conflict (id) do nothing;
