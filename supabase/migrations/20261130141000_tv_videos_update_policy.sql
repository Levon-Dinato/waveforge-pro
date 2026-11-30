-- Politique UPDATE manquante sur tv_videos (nécessaire pour l'édition/réordonnancement du programme TV)
drop policy if exists "tv_videos_update" on public.tv_videos;
create policy "tv_videos_update" on public.tv_videos for update using (auth.uid() is not null);
