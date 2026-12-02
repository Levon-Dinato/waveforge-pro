-- Projets IA : morceaux générés sauvegardés par l'utilisateur (à reprendre / télécharger).
CREATE TABLE IF NOT EXISTS ia_projects (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text,
  prompt text,
  mode text DEFAULT 'generate',
  audio_url text NOT NULL,
  reference_url text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ia_projects_user_id_idx ON ia_projects(user_id);

ALTER TABLE ia_projects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ia_projects_select" ON ia_projects;
CREATE POLICY "ia_projects_select" ON ia_projects FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "ia_projects_insert" ON ia_projects;
CREATE POLICY "ia_projects_insert" ON ia_projects FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "ia_projects_delete" ON ia_projects;
CREATE POLICY "ia_projects_delete" ON ia_projects FOR DELETE USING (auth.uid() = user_id);
