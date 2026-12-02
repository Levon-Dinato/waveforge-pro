// api/treblo.js
// Proxy vers l'API Treblo (Melodia v3) — génération musicale IA.
// La clé est stockée dans la variable d'env TREBLO_API_KEY (Vercel), jamais exposée au front.
// Page correspondante : /treblo (non liée dans la nav = inactif pour le grand public).

const TREBLO_API = 'https://api.treblo.com/v1';

export default async function handler(req, res) {
  const KEY = process.env.TREBLO_API_KEY || '';
  if (!KEY) {
    return res.status(500).json({ error: 'TREBLO_API_KEY non configurée' });
  }
  const headers = {
    Authorization: `Bearer ${KEY}`,
    'Content-Type': 'application/json',
  };

  // POST → démarre une génération (renvoie task_id / task_ids)
  // `mode` route vers : generate (défaut) | reference (cover/voice/style) | extend
  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      const { mode = 'generate', ...params } = body;
      let endpoint = `${TREBLO_API}/generations/v3`;
      if (mode === 'reference') endpoint = `${TREBLO_API}/generations/v3/reference`;
      else if (mode === 'extend') endpoint = `${TREBLO_API}/generations/v3/extend`;
      const r = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(params),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        return res.status(r.status).json({ error: data.error || data.message || 'Erreur Treblo', detail: data });
      }
      return res.status(200).json(data);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  // GET ?task_id=xxx → statut de la tâche (+ URLs si terminée)
  if (req.method === 'GET') {
    const taskId = String(req.query.task_id || '');
    if (!taskId) return res.status(400).json({ error: 'task_id manquant' });
    try {
      // 1. Statut (le endpoint renvoie une chaîne JSON : GENERATING / SUCCESS / FAILURE …)
      const st = await fetch(`${TREBLO_API}/generations/status/${taskId}`, { headers });
      const status = await st.json().catch(() => 'UNKNOWN');
      const out = { status };

      // 2. Si terminé, on récupère le résultat complet
      if (status === 'SUCCESS') {
        const rr = await fetch(`${TREBLO_API}/generations/${taskId}`, { headers });
        const result = await rr.json().catch(() => ({}));
        out.song_paths = result.song_paths || [];
        out.audio_urls = result.audio_urls || [];
      } else if (status === 'FAILURE') {
        const rr = await fetch(`${TREBLO_API}/generations/${taskId}`, { headers });
        const result = await rr.json().catch(() => ({}));
        out.error_message = result.error_message || 'Génération échouée';
      }
      return res.status(200).json(out);
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  return res.status(405).json({ error: 'Méthode non autorisée' });
}
