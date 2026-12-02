// src/pages/TrebloPage.tsx
// Générateur de musique IA — white-label ELEKTRAQ (inspiré du modèle Treblo).
// INACTIF pour le grand public : route /musique-ia non liée dans la nav.
// Layout pleine largeur : création à gauche, visuel « en cours de création » à droite.
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useIsMobile } from '../hooks/useIsMobile';
import { supabase, AUDIO_BUCKET } from '../lib/supabase';
import { trebloGenerate, trebloStatus } from '../lib/treblo';

type Mode = 'generate' | 'remix' | 'extend';

interface Project {
  id: string;
  title: string;
  prompt: string;
  mode: string;
  audio_url: string;
  reference_url: string | null;
  created_at: string;
}

export const TrebloPage: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { user, isAdmin } = useAuth();
  const isMobile = useIsMobile(900);

  const [mode, setMode] = useState<Mode>('generate');
  const [prompt, setPrompt] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [tags, setTags] = useState('');
  const [instrumental, setInstrumental] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  const [refFile, setRefFile] = useState<File | null>(null);
  const [refUrl, setRefUrl] = useState('');
  const [uploadingRef, setUploadingRef] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [status, setStatus] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [error, setError] = useState('');

  const [projects, setProjects] = useState<Project[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current); }, []);

  const fetchProjects = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('ia_projects')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setProjects(data as Project[]);
  }, [user]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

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

  const saveProject = async (url: string) => {
    if (!user) return;
    const { data } = await supabase.from('ia_projects').insert({
      user_id: user.id,
      title: prompt.trim().slice(0, 80) || (mode === 'remix' ? 'Remix IA' : mode === 'extend' ? 'Extrait IA' : 'Morceau IA'),
      prompt: prompt.trim(),
      mode,
      audio_url: url,
      reference_url: refUrl || null,
    }).select().single();
    if (data) setProjects((prev) => [data as Project, ...prev]);
  };

  const deleteProject = async (id: string) => {
    await supabase.from('ia_projects').delete().eq('id', id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  const resumeProject = (p: Project) => {
    setMode((p.mode as Mode) || 'generate');
    setPrompt(p.prompt || '');
    if (p.reference_url) { setRefUrl(p.reference_url); setRefFile(null); }
    setAudioUrl('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
            if (url) { setAudioUrl(url); saveProject(url); }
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

  if (!isAdmin) {
    return (
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '60px 20px', color: colors.textMain, background: colors.bg, minHeight: '100vh', fontFamily: 'Inter, sans-serif', textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>🔒</div>
        <h1 style={{ fontSize: 24, fontWeight: 900, margin: '0 0 8px 0' }}>Accès réservé au développement</h1>
        <p style={{ color: colors.textMuted, fontSize: 14 }}>Cette fonction est en cours de développement et n'est accessible qu'à l'administrateur.</p>
      </div>
    );
  }

  const modeLabel = mode === 'remix' ? '🔀 Remix' : mode === 'extend' ? '➕ Extrait' : '🎹 Génération';

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: isMobile ? '28px 16px' : '40px 24px', color: colors.textMain, background: colors.bg, minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
      {/* EN-TÊTE */}
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <h1 style={{ fontSize: 30, fontWeight: 900, margin: '0 0 6px 0', letterSpacing: '-1px' }}>Commence ton chef-d'œuvre</h1>
        <p style={{ color: colors.textMuted, fontSize: 14, margin: 0 }}>
          Décris un morceau, ou upload une piste pour la remixer / l'étendre.
          <span style={{ fontSize: 10, fontWeight: 900, color: colors.accent, border: `1px solid ${colors.accent}`, padding: '2px 8px', borderRadius: 20, marginLeft: 8 }}>PRIVÉ · BÊTA</span>
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1fr) 360px', gap: 24, alignItems: 'start' }}>
        {/* COLONNE GAUCHE : création + projets */}
        <div style={{ minWidth: 0 }}>
          <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 16, padding: 20 }}>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Description du morceau… ex : « un house piano entraînant, vocal féminin, pour le club »"
              rows={3}
              style={{ ...inputStyle, fontSize: 16, resize: 'vertical' }}
            />

            <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap', alignItems: 'center' }}>
              {modes.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  style={{
                    padding: '8px 16px', background: mode === m.id ? colors.accent : 'transparent',
                    color: mode === m.id ? '#000' : colors.textMain, border: `1px solid ${mode === m.id ? colors.accent : colors.border}`,
                    borderRadius: 20, fontWeight: 800, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
                  }}
                >
                  {m.icon} {m.label}
                </button>
              ))}
              <button onClick={() => setShowOptions((v) => !v)} style={{ padding: '8px 14px', background: 'transparent', border: `1px solid ${colors.border}`, borderRadius: 20, color: colors.textMuted, fontWeight: 700, fontSize: 12, cursor: 'pointer', marginLeft: 'auto' }}>
                {showOptions ? '−' : '+'} Options
              </button>
            </div>

            {showOptions && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14, paddingTop: 14, borderTop: `1px solid ${colors.border}` }}>
                {(mode === 'remix' || mode === 'extend') && (
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 800, color: colors.textMuted, display: 'block', marginBottom: 6 }}>
                      {mode === 'remix' ? '🔀 Piste à remixer (MP3/WAV/FLAC, max 40 Mo)' : '➕ Morceau à étendre'}
                    </label>
                    <input type="file" accept="audio/*" onChange={handleFileChange} style={{ fontSize: 13, color: colors.textMuted }} />
                    {uploadingRef && <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6 }}>⏳ Upload…</div>}
                    {refUrl && !uploadingRef && <div style={{ fontSize: 12, color: colors.accent, marginTop: 6, fontWeight: 700 }}>✓ Piste prête ({refFile?.name || 'réutilisée'})</div>}
                  </div>
                )}

                <input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="Tags séparés par des virgules (ex : house, piano, female vocalist)"
                  style={{ ...inputStyle, fontSize: 13 }}
                />

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                  <input type="checkbox" checked={instrumental} onChange={(e) => setInstrumental(e.target.checked)} style={{ width: 16, height: 16, accentColor: colors.accent, cursor: 'pointer' }} />
                  Instrumental
                </label>

                {mode === 'generate' && !instrumental && (
                  <textarea
                    value={lyrics}
                    onChange={(e) => setLyrics(e.target.value)}
                    placeholder={'[Verse]\nTes paroles…\n\n[Chorus]\n…'}
                    rows={5}
                    style={{ ...inputStyle, fontSize: 13, resize: 'vertical', fontFamily: 'monospace' }}
                  />
                )}
              </div>
            )}

            <button
              onClick={handleGenerate}
              disabled={generating || uploadingRef}
              style={{ marginTop: 16, width: '100%', padding: '14px 24px', background: colors.accent, color: '#000', border: 'none', borderRadius: 12, fontWeight: 800, fontSize: 15, cursor: (generating || uploadingRef) ? 'default' : 'pointer', opacity: (generating || uploadingRef) ? 0.7 : 1 }}
            >
              {generating ? 'Génération en cours…' : mode === 'remix' ? '🔀 Remixer' : mode === 'extend' ? '➕ Étendre' : '🎹 Générer'}
            </button>
            {error && <div style={{ fontSize: 13, color: '#ff5c7a', fontWeight: 700, marginTop: 12 }}>⚠️ {error}</div>}
          </div>

          {/* PROJETS */}
          <div style={{ marginTop: 28 }}>
            <h2 style={{ fontSize: 18, fontWeight: 900, margin: 0 }}>Tes morceaux vivent ici</h2>
            <p style={{ fontSize: 12, color: colors.textMuted, margin: '4px 0 16px 0' }}>Reprends, télécharge ou supprime tes créations.</p>
          </div>

          {projects.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: colors.textMuted, background: colors.panelBg, borderRadius: 12, border: `1px dashed ${colors.border}`, fontSize: 13 }}>
              Aucun projet pour le moment. Génère ton premier morceau !
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {projects.map((p) => (
                <div key={p.id} style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 800, color: colors.textMain, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.title}</div>
                      <div style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>
                        {p.mode === 'remix' ? '🔀 Remix' : p.mode === 'extend' ? '➕ Extrait' : '🎹 Généré'} · {new Date(p.created_at).toLocaleDateString('fr-FR')}
                      </div>
                    </div>
                    <a href={p.audio_url} target="_blank" rel="noreferrer" download style={{ fontSize: 12, fontWeight: 700, color: colors.accent, textDecoration: 'none', padding: '6px 12px', border: `1px solid ${colors.accent}`, borderRadius: 8 }}>⬇️</a>
                    <button onClick={() => resumeProject(p)} style={{ fontSize: 12, fontWeight: 700, color: colors.textMain, background: 'transparent', border: `1px solid ${colors.border}`, borderRadius: 8, padding: '6px 12px', cursor: 'pointer' }}>↻ Reprendre</button>
                    <button onClick={() => deleteProject(p.id)} style={{ fontSize: 12, fontWeight: 700, color: '#ff5c7a', background: 'transparent', border: `1px solid #ff5c7a`, borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}>✕</button>
                  </div>
                  <audio controls style={{ width: '100%' }} src={p.audio_url} preload="none" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* COLONNE DROITE : visuel en cours de création */}
        <div style={{ position: 'sticky', top: 24 }}>
          <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 16, padding: 24, textAlign: 'center', minHeight: 320, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 2, color: colors.textMuted, marginBottom: 20 }}>En cours de création</div>

            {!generating && !audioUrl && (
              <>
                <div style={{ width: 120, height: 120, borderRadius: '50%', background: `linear-gradient(135deg, ${colors.accent}30, ${colors.accent}10)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, marginBottom: 16, border: `2px dashed ${colors.accent}40` }}>🎵</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: colors.textMain }}>{modeLabel}</div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6, maxWidth: 240 }}>Ton morceau apparaîtra ici une fois généré.</div>
              </>
            )}

            {generating && (
              <>
                <div style={{ width: 120, height: 120, borderRadius: '50%', background: `linear-gradient(135deg, ${colors.accent}, ${colors.accent}70)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, marginBottom: 16, animation: 'pulseLive 1.5s infinite', boxShadow: `0 0 60px ${colors.accent}60` }}>🎚️</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: colors.textMain }}>Génération en cours…</div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6 }}>{status}</div>
                <div style={{ fontSize: 11, color: colors.textMuted, marginTop: 4 }}>Ça arrive dans ~1-2 min</div>
              </>
            )}

            {audioUrl && (
              <>
                <div style={{ width: 120, height: 120, borderRadius: '50%', background: `linear-gradient(135deg, ${colors.accent}, ${colors.accent}70)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, marginBottom: 16, boxShadow: `0 0 60px ${colors.accent}50` }}>✅</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: colors.accent, marginBottom: 12 }}>Morceau prêt</div>
                <audio controls autoPlay style={{ width: '100%' }} src={audioUrl} />
                <a href={audioUrl} target="_blank" rel="noreferrer" download style={{ display: 'inline-block', marginTop: 14, padding: '10px 20px', background: colors.accent, color: '#000', borderRadius: 10, fontWeight: 800, fontSize: 13, textDecoration: 'none' }}>⬇️ Télécharger</a>
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`@keyframes pulseLive { 0% { opacity: 1; transform: scale(1); } 50% { opacity: 0.55; transform: scale(0.96); } 100% { opacity: 1; transform: scale(1); } }`}</style>
    </div>
  );
};
