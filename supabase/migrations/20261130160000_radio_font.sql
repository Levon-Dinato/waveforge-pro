-- Choix de typo (police) pour la page radio de chaque artiste
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS radio_font text;
