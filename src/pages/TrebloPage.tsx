// src/pages/TrebloPage.tsx
// Générateur de musique IA (Melodia v3) — white-label ELEKTRAQ.
// INACTIF pour le grand public : la route existe mais n'est pas liée dans la nav.
// Modes : générer (prompt), remixer (cover à partir d'un fichier), étendre (suite d'un morceau).
import React, { useState, useEffect, useRef } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { supabase, AUDIO_BUCKET } from '../lib/supabase';
import { trebloGenerate, trebloStatus } from '../lib/treblo';

type Mode = 'generate' | 'remix' | 'extend';

export const TrebloPage: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { user } = useAuth();

  const [mode, setMode] = useState<Mode>('generate');
  const [prompt, setPrompt] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [tags, setTags] = useState('');
  const [instrumental, setInstrumental] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);

  const [refFile, setRefFile] = useState<File | null>(null);
  const [refUrl, setRefUrl] = useState('');
  const [uploadingRef, setUploadingRef] = useState(false);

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

  const modes: { id: Mode; label: string; icon: string }[] = [
    { id: 'generate', label: 'Générer', icon: '🎹' },
    { id: 'remix', label: 'Remixer', icon: '🔀' },
    { id: 'extend', label: 'Étendre', icon: '➕' },
  ];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRefFile(file);
    setRefUrl('');
    setError('');
    setUploadingRef(true);
    try {
      const ext = file.name.split('.').pop() || 'mp3';
      const fileName = `${user?.id || 'anon'}/ia-ref-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(AUDIO_BUCKET).upload(fileName, file);
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(fileName);
      setRefUrl(urlData.publicUrl);
    } catch (err: any) {
      setError('Upload échoué : ' + (err.message || err));
    } finally {
      setUploadingRef(false);
    }
  };

  const handleGenerate = async () => {
    setError('');
    setAudioUrl('');

    if (mode === 'generate' && !prompt.trim() && !lyrics.trim()) { setError('Renseigne un prompt ou des paroles.'); return; }
    if ((mode === 'remix' || mode === 'extend') && !refUrl) { setError("Upload d'abord une piste à remixer/étendre."); return; }

    const body: any = {};
    if (mode === 'generate') {
      body.mode = 'generate';
      body.prompt = prompt.trim();
      if (!instrumental && lyrics.trim()) body.lyrics = lyrics.trim();
      if (tags.trim()) body.tags = tags.split(',').map((t) => t.trim()).filter(Boolean);
      if (instrumental) body.instrumental = true;
    } else if (mode === 'remix') {
      body.mode = 'reference';
      body.reference_mode = 'cover';
      body.audio_url = refUrl;
      body.prompt = prompt.trim();
      if (tags.trim()) body.tags = tags.split(',').map((t) => t.trim()).filter(Boolean);
      if (instrumental) body.instrumental = true;
    } else {
      body.mode = 'extend';
      body.audio_url = refUrl;
      body.prompt = prompt.trim();
    }

    setGenerating(true);
    setStatus('Démarrage…');
    try {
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
      <p style={{ color: colors.textMuted, fontSize: 14, margin: '0 0 20px 0', lineHeight: 1.5 }}>
        Décris ton morceau, ou upload une piste pour la remixer / l'étendre. L'IA ELEKTRAQ génère en quelques secondes.
      </p>

      {/* Sélecteur de mode */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {modes.map((m) => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            style={{
              padding: '10px 18px', background: mode === m.id ? colors.accent : colors.panelBg,
              color: mode === m.id ? '#000' : colors.textMain, border: `1px solid ${mode === m.id ? colors.accent : colors.border}`,
              borderRadius: 10, fontWeight: 800, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            {m.icon} {m.label}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Upload de la piste de référence (remix / extend) */}
        {(mode === 'remix' || mode === 'extend') && (
          <div style={{ background: colors.panelBg, border: `1px dashed ${colors.border}`, borderRadius: 12, padding: 16 }}>
            <label style={{ fontSize: 13, fontWeight: 800, color: colors.textMain, display: 'block', marginBottom: 8 }}>
              {mode === 'remix' ? '🔀 Piste à remixer (MP3/WAV/FLAC, max 40 Mo)' : '➕ Morceau à étendre'}
            </label>
            <input type="file" accept="audio/*" onChange={handleFileChange} style={{ fontSize: 13, color: colors.textMuted }} />
            {uploadingRef && <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 8 }}>⏳ Upload…</div>}
            {refUrl && !uploadingRef && <div style={{ fontSize: 12, color: colors.accent, marginTop: 8, fontWeight: 700 }}>✓ Piste prête ({refFile?.name})</div>}
          </div>
        )}

        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={mode === 'remix' ? 'Décris la nouvelle version (ex : version house piano, plus lente…)' : mode === 'extend' ? 'Décris la suite (ex : ajoute un solo de guitare puis un dernier refrain)' : 'Décris ton morceau : « un house piano entraînant, vocal féminin, pour le club »'}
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
          {mode === 'generate' && (
            <button onClick={() => setShowLyrics((v) => !v)} style={{ padding: '10px 14px', background: 'transparent', border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
              {showLyrics ? 'Masquer paroles' : 'Mes paroles'}
            </button>
          )}
        </div>

        {showLyrics && mode === 'generate' && !instrumental && (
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
          disabled={generating || uploadingRef}
          style={{ padding: '14px 24px', background: colors.accent, color: '#000', border: 'none', borderRadius: 12, fontWeight: 800, fontSize: 15, cursor: (generating || uploadingRef) ? 'default' : 'pointer', opacity: (generating || uploadingRef) ? 0.7 : 1 }}
        >
          {generating ? 'Génération en cours…' : mode === 'remix' ? '🔀 Remixer' : mode === 'extend' ? '➕ Étendre' : '🎹 Générer'}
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
