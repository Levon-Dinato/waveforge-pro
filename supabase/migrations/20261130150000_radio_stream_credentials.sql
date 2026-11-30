-- Multi-radios : identifiants de diffusion par radio (direct + flux)
-- Chaque radio a son hôte, son port d'entrée live, son mot de passe et son montpoint.
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS radio_stream_host text,
  ADD COLUMN IF NOT EXISTS radio_stream_port integer,
  ADD COLUMN IF NOT EXISTS radio_stream_password text,
  ADD COLUMN IF NOT EXISTS radio_stream_mount text;

-- Seed : la radio ELEKTRAQ avec ses identifiants existants (serveur en production)
UPDATE profiles
SET radio_stream_host = '134.209.206.13',
    radio_stream_port = 8005,
    radio_stream_password = 'e1928c11e970844debbdc948',
    radio_stream_mount = 'elektraq'
WHERE username = 'ELEKTRAQ'
  AND radio_stream_mount IS NULL;
