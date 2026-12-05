-- Compteur global d'écoutes de la radio : ne baisse jamais, même quand on retire des morceaux.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS radio_total_plays integer NOT NULL DEFAULT 0;

-- RPC SECURITY DEFINER : incrémente le total global (les RLS empêchent un PATCH anon).
CREATE OR REPLACE FUNCTION increment_radio_total_plays(p_radio_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE profiles SET radio_total_plays = COALESCE(radio_total_plays, 0) + 1 WHERE id = p_radio_id;
$$;
