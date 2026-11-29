// api/generate-cover.js
// Génère une pochette d'album par IA via Replicate.
// Nécessite la variable d'environnement REPLICATE_API_TOKEN (Vercel → Settings → Environment Variables).

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) {
    return res.status(500).json({ error: 'IA non configurée (REPLICATE_API_TOKEN manquante)' });
  }

  const { prompt, aspect_ratio } = req.body || {};
  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Prompt manquant' });
  }
  const aspect = aspect_ratio === '9:16' || aspect_ratio === '16:9' ? aspect_ratio : '1:1';

  try {
    // 1) Lancer la génération (flux-schnell : rapide et économique)
    const createRes = await fetch('https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions', {
      method: 'POST',
      headers: {
        Authorization: `Token ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: {
          prompt: prompt.trim(),
          aspect_ratio: aspect,
          output_format: 'png',
        },
      }),
    });

    const prediction = await createRes.json();
    if (!createRes.ok) {
      return res.status(createRes.status).json({ error: prediction.detail || 'Erreur Replicate' });
    }

    const getUrl = prediction.urls && prediction.urls.get;
    if (!getUrl) {
      return res.status(500).json({ error: 'URL de prédiction manquante' });
    }

    // 2) Attendre la fin de la génération
    let result = prediction;
    let tries = 0;
    while (
      result.status !== 'succeeded' &&
      result.status !== 'failed' &&
      result.status !== 'canceled' &&
      tries < 60
    ) {
      await new Promise((r) => setTimeout(r, 1500));
      const pollRes = await fetch(getUrl, {
        headers: { Authorization: `Token ${token}` },
      });
      result = await pollRes.json();
      tries += 1;
    }

    if (result.status !== 'succeeded') {
      return res.status(500).json({ error: result.error || 'Génération échouée' });
    }

    const output = result.output;
    const imageUrl = Array.isArray(output) ? output[0] : output;
    if (!imageUrl) {
      return res.status(500).json({ error: 'Aucune image retournée' });
    }

    return res.status(200).json({ imageUrl });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Erreur serveur' });
  }
}
