-- Aperçu 30 secondes pour l'écoute sans téléchargement
-- À exécuter dans le SQL Editor de Supabase.

alter table public.tracks
  add column if not exists preview_url text;
