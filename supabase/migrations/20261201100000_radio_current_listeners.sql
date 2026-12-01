-- Compteur d'auditeurs courant du flux (mis à jour par count-plays.mjs)
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS radio_current_listeners integer DEFAULT 0;
