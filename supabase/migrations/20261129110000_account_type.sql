-- Rôle du compte : 'dj' (défaut), 'producer', 'label'
-- À exécuter dans le SQL Editor de Supabase.

alter table public.profiles
  add column if not exists account_type text not null default 'dj';
