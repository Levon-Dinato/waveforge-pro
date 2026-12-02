// src/pages/TrebloPage.tsx
// Générateur de musique IA (Treblo Melodia v3).
// INACTIF pour le grand public : la route existe mais n'est pas liée dans la nav.
import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { trebloGenerate, trebloStatus } from '../lib/treblo';

export const TrebloPage: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { user } = useAuth();

  const [prompt, setPrompt] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [tags, setTags] = useState('');
  const [instrumental, setInstrumental] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [status, setStatus] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [error, setError] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  const colors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    panelBg: isDark ? '#121212' : '#ffffff',
    inputBg: isDark ? '#1f1f1f' : '#f3f4f6',
    border: isDark ? '#333333' : '#e5e7eb',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#a1a1aa' : '#666666',
    accent: '#94c748',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '12px 14px', background: colors.inputBg,
    border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain,
    fontSize: 14, outline: 'none', boxSizing: 'border-box', fontFamily: 'Inter, sans-serif',
  };

  const handleGenerate = async () => {
    if (!prompt.trim() && !lyrics.trim()) { setError('Renseigne un prompt ou des paroles.'); return; }
    setError('');
    setAudioUrl('');
    setGenerating(true);
    setStatus('Démarrage…');
    try {
      const body: any = { prompt: prompt.trim() };
      if (!instrumental && lyrics.trim()) body.lyrics = lyrics.trim();
      if (tags.trim()) body.tags = tags.split(',').map((t) => t.trim()).filter(Boolean);
      if (instrumental) body.instrumental = true;

      const data = await trebloGenerate(body);
      const taskId = data.task_id || data.task_ids?.[0];
      if (!taskId) throw new Error('Pas de task_id reçu');

      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(async () => {
        try {
          const s = await trebloStatus(taskId);
          setStatus(s.status || '');
          if (s.status === 'SUCCESS') {
            if (pollRef.current) clearInterval(pollRef.current);
            setGenerating(false);
            const url = s.song_paths?.[0] || s.audio_urls?.[0];
            if (url) { setAudioUrl(url); setHistory((prev) => [url, ...prev].slice(0, 20)); }
          } else if (s.status === 'FAILURE') {
            if (pollRef.current) clearInterval(pollRef.current);
            setGenerating(false);
            setError(s.error_message || 'Échec de la génération');
          }
        } catch (e: any) {
          if (pollRef.current) clearInterval(pollRef.current);
          setGenerating(false);
          setError(e.message);
        }
      }, 4000);
    } catch (e: any) {
      setGenerating(false);
      setError(e.message);
    }
  };

  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '40px 20px', color: colors.textMain, background: colors.bg, minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
        <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0, letterSpacing: '-0.5px' }}>🎵 Musique IA</h1>
        <span style={{ fontSize: 10, fontWeight: 900, color: colors.accent, border: `1px solid ${colors.accent}`, padding: '3px 10px', borderRadius: 20 }}>PRIVÉ · BÊTA</span>
      </div>
      <p style={{ color: colors.textMuted, fontSize: 14, margin: '0 0 24px 0', lineHeight: 1.5 }}>
        Décris ton morceau, choisis un style, et l'IA ELEKTRAQ le génère en quelques secondes. Fonction privée — accessible en direct uniquement.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Décris ton morceau : « un house piano entraînant, vocal féminin, pour le club »"
          rows={3}
          style={{ ...inputStyle, resize: 'vertical' }}
        />

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags séparés par des virgules (ex : house, piano, female vocalist)"
            style={{ ...inputStyle, flex: 1, minWidth: 200 }}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            <input type="checkbox" checked={instrumental} onChange={(e) => setInstrumental(e.target.checked)} style={{ width: 16, height: 16, accentColor: colors.accent, cursor: 'pointer' }} />
            Instrumental
          </label>
          <button onClick={() => setShowLyrics((v) => !v)} style={{ padding: '10px 14px', background: 'transparent', border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
            {showLyrics ? 'Masquer paroles' : 'Mes paroles'}
          </button>
        </div>

        {showLyrics && !instrumental && (
          <textarea
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder={'[Verse]\nTes paroles…\n\n[Chorus]\n…'}
            rows={6}
            style={{ ...inputStyle, resize: 'vertical', fontFamily: 'monospace' }}
          />
        )}

        <button
          onClick={handleGenerate}
          disabled={generating}
          style={{ padding: '14px 24px', background: colors.accent, color: '#000', border: 'none', borderRadius: 12, fontWeight: 800, fontSize: 15, cursor: generating ? 'default' : 'pointer', opacity: generating ? 0.7 : 1 }}
        >
          {generating ? 'Génération en cours…' : '🎹 Générer'}
        </button>

        {status && !audioUrl && (
          <div style={{ fontSize: 13, color: colors.textMuted, fontWeight: 600 }}>
            ⏳ {status} {generating ? '— le morceau arrive (~1-2 min)…' : ''}
          </div>
        )}

        {error && <div style={{ fontSize: 13, color: '#ff5c7a', fontWeight: 700 }}>⚠️ {error}</div>}

        {audioUrl && (
          <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: colors.accent }}>✅ Morceau généré</div>
            <audio controls autoPlay style={{ width: '100%' }} src={audioUrl} />
            <a href={audioUrl} target="_blank" rel="noreferrer" download style={{ fontSize: 12, fontWeight: 700, color: colors.accent, textDecoration: 'none' }}>⬇️ Télécharger</a>
          </div>
        )}

        {history.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Historique de session</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {history.map((url, i) => (
                <audio key={i} controls style={{ width: '100%' }} src={url} preload="none" />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
