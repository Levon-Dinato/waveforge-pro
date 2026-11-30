-- Programme TV linéaire : durée (en secondes) de chaque clip.
-- Utilisée pour calculer la position courante du programme à partir de l'heure,
-- afin que la chaîne soit synchronisée pour tous les visiteurs (même après refresh).
alter table public.tv_videos add column if not exists duration integer not null default 240;
