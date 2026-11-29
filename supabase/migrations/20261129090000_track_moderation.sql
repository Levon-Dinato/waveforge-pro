-- Modération des titres du record pool + déclaration de droits
-- À exécuter dans le SQL Editor de Supabase AVANT de déployer le code correspondant.

-- 1) Statut de modération : 'pending' (en attente), 'approved' (publié), 'rejected' (refusé)
--    Valeur par défaut 'approved' pour que les ~1200 titres existants restent visibles.
alter table public.tracks
  add column if not exists status text not null default 'approved';

-- 2) Date de confirmation des droits par l'artiste (signature légale horodatée)
alter table public.tracks
  add column if not exists rights_confirmed_at timestamptz;

-- 3) Index pour retrouver rapidement les titres en attente de modération
create index if not exists tracks_status_idx on public.tracks (status);
