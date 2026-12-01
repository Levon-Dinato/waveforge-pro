-- Vérification « DJ Vérifié » : un DJ déclare son club / sa sonorisation
-- pour accéder aux téléchargements (record pool). L'admin approuve ou refuse.
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS dj_verification_status text DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS dj_club_name text,
  ADD COLUMN IF NOT EXISTS dj_sound_system text,
  ADD COLUMN IF NOT EXISTS dj_city text;
