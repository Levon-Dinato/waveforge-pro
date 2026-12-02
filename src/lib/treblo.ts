// src/lib/treblo.ts
// Client pour l'API Treblo (via le proxy api/treblo.js).

export interface TrebloGenerateParams {
  prompt?: string;
  lyrics?: string;
  tags?: string[];
  instrumental?: boolean;
  length_range?: [number, number];
  num_songs?: number;
  model?: string;
  [key: string]: any;
}

export async function trebloGenerate(params: TrebloGenerateParams): Promise<any> {
  const res = await fetch('/api/treblo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.message || 'Erreur Treblo');
  return data;
}

export async function trebloStatus(taskId: string): Promise<{ status: string; song_paths?: string[]; error_message?: string }> {
  const res = await fetch(`/api/treblo?task_id=${encodeURIComponent(taskId)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Erreur Treblo');
  return data;
}
