-- Activation/désactivation d'une vidéo sur la TV (comme in_radio pour la radio)
alter table public.tv_videos add column if not exists in_tv boolean not null default true;
