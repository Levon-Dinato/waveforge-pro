-- Titre du morceau en cours de diffusion (mis à jour par count-plays.mjs)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS radio_current_title text;
