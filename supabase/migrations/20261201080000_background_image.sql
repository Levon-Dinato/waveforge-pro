-- Image de fond pour les pages premium hors accueil (en complément de la vidéo)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS background_image_url text;
