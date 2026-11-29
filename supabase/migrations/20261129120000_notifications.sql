-- Notifications in-app (modération, etc.)
-- À exécuter dans le SQL Editor de Supabase.
-- NB : on utilise `is_read` car `read` est un mot réservé en PostgreSQL.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'info',
  message text not null,
  track_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, is_read);
