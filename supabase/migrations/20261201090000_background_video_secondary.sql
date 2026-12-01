-- Seconde vidéo de fond pour les pages premium hors accueil
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS background_video_url_secondary text;
