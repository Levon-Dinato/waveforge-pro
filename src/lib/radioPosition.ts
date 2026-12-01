// src/lib/radioPosition.ts
// Position déterministe dans le programme radio (même logique que le serveur
// provision-radios.mjs et que RadioLayout/PlayerPage). Sert à afficher le titre
// en cours quand la radio diffuse son flux Icecast (aucun currentTrack local).

export const RADIO_EPOCH = new Date('2024-01-01T00:00:00Z').getTime();

export const durationOf = (t: any): number =>
  t && t.duration && t.duration > 0 ? t.duration : t?.is_jingle ? 15 : 240;

export function currentTrackIndex(program: any[], now: number = Date.now()): number {
  if (!program || program.length === 0) return 0;
  const total = program.reduce((a, t) => a + durationOf(t), 0);
  const elapsed = Math.floor((now - RADIO_EPOCH) / 1000);
  let t = ((elapsed % total) + total) % total;
  for (let i = 0; i < program.length; i++) {
    if (t < durationOf(program[i])) return i;
    t -= durationOf(program[i]);
  }
  return 0;
}

export function computeNowPlaying(program: any[], now: number = Date.now()): any | null {
  if (!program || program.length === 0) return null;
  return program[currentTrackIndex(program, now)] || null;
}

// Retrouve le titre correspondant au titre réel du flux Icecast (format "artist - title").
// Plus fiable que le calcul déterministe (dérive due aux durées imprécises).
export function matchTrackByTitle(title: string, program: any[]): any | null {
  if (!title || !program || program.length === 0) return null;
  const norm = (s: string) => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const nt = norm(title);
  const exact = program.find((t) => norm(`${t.artist} - ${t.title}`) === nt);
  if (exact) return exact;
  const byTitle = program.find((t) => norm(t.title) === nt);
  if (byTitle) return byTitle;
  return program.find((t) => nt.includes(norm(t.title)) || norm(t.title).includes(nt)) || null;
}
