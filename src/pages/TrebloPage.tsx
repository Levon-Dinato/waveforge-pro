// src/pages/TrebloPage.tsx
// Générateur de musique IA — white-label ELEKTRAQ. Réservé à l'admin (développement).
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

// Icônes SVG minimalistes (trait fin)
const Ic = {
  music: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>,
  shuffle: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 3 21 3 21 8" /><line x1="4" y1="20" x2="21" y2="3" /><polyline points="21 16 21 21 16 21" /><line x1="15" y1="15" x2="21" y2="21" /><line x1="4" y1="4" x2="9" y2="9" /></svg>,
  plus: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>,
  download: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>,
  refresh: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>,
  trash: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>,
  check: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>,
  wave: (s = 16) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>,
};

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

  const A = '#94c748';
  const colors = {
    bg: isDark ? '#08080c' : '#f7f8fa',
    panelBg: isDark ? '#141419' : '#ffffff',
    inputBg: isDark ? '#1b1b22' : '#f2f3f7',
    border: isDark ? '#2a2a33' : '#e6e8ef',
    textMain: isDark ? '#ffffff' : '#14151a',
    textMuted: isDark ? '#9a9aa6' : '#6b6c76',
    textSubtle: isDark ? '#6b6c76' : '#9a9aa6',
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '14px 16px', background: colors.inputBg,
    border: `1px solid ${colors.border}`, borderRadius: 12, color: colors.textMain,
    fontSize: 15, outline: 'none', boxSizing: 'border-box', fontFamily: 'Inter, sans-serif',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  };

  const modes: { id: Mode; label: string; icon: (s?: number) => React.ReactNode }[] = [
    { id: 'generate', label: 'Générer', icon: Ic.music },
    { id: 'remix', label: 'Remixer', icon: Ic.shuffle },
    { id: 'extend', label: 'Étendre', icon: Ic.plus },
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
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '80px 20px', color: colors.textMain, background: colors.bg, minHeight: '100vh', fontFamily: 'Inter, sans-serif', textAlign: 'center' }}>
        <div style={{ fontSize: 44, marginBottom: 16 }}>🔒</div>
        <h1 style={{ fontSize: 24, fontWeight: 900, margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>Accès réservé au développement</h1>
        <p style={{ color: colors.textMuted, fontSize: 14 }}>Cette fonction n'est accessible qu'à l'administrateur.</p>
      </div>
    );
  }

  const modeLabel = mode === 'remix' ? 'Remix' : mode === 'extend' ? 'Extrait' : 'Génération';

  return (
    <div style={{ position: 'relative', minHeight: '100vh', color: colors.textMain, background: colors.bg, fontFamily: 'Inter, sans-serif', overflow: 'hidden' }}>
      <div style={{ position: 'fixed', top: -200, left: '50%', transform: 'translateX(-50%)', width: 700, height: 500, background: `radial-gradient(circle, ${A}22 0%, transparent 60%)`, pointerEvents: 'none', zIndex: 0 }} />

      <div style={{ position: 'relative', zIndex: 1, maxWidth: 1180, margin: '0 auto', padding: isMobile ? '28px 16px' : '48px 24px' }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 14px', borderRadius: 30, fontSize: 11, fontWeight: 800, letterSpacing: '1.5px', textTransform: 'uppercase', color: A, background: `${A}14`, border: `1px solid ${A}40`, marginBottom: 16 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: A, boxShadow: `0 0 10px ${A}`, animation: 'pulseDot 2s infinite' }} />
            Musique IA · Bêta privée
          </div>
          <h1 style={{ fontSize: isMobile ? 30 : 42, fontWeight: 900, margin: '0 0 10px 0', letterSpacing: '-1.5px', lineHeight: 1.05 }}>
            Commence ton{' '}<span style={{ background: `linear-gradient(120deg, ${A}, #c5e88a)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>chef-d'œuvre</span>
          </h1>
          <p style={{ color: colors.textMuted, fontSize: 15, margin: 0, maxWidth: 520, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6 }}>
            Décris un morceau, ou upload une piste pour la remixer / l'étendre.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0, 1fr) 380px', gap: 28, alignItems: 'start' }}>
          {/* COLONNE GAUCHE */}
          <div style={{ minWidth: 0 }}>
            <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 20, padding: 24, boxShadow: isDark ? '0 20px 50px rgba(0,0,0,0.45)' : '0 20px 50px rgba(20,21,26,0.06)' }}>
              <div style={{ display: 'flex', gap: 6, padding: 5, background: colors.inputBg, borderRadius: 14, marginBottom: 18, width: 'fit-content' }}>
                {modes.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    style={{
                      padding: '9px 18px', borderRadius: 10, border: 'none', cursor: 'pointer',
                      background: mode === m.id ? A : 'transparent',
                      color: mode === m.id ? '#0a0a0a' : colors.textMuted,
                      fontWeight: 800, fontSize: 13, transition: 'all 0.2s',
                      display: 'flex', alignItems: 'center', gap: 7, boxShadow: mode === m.id ? `0 4px 14px ${A}50` : 'none',
                    }}
                  >
                    {m.icon(15)} {m.label}
                  </button>
                ))}
              </div>

              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onFocus={(e) => { e.target.style.borderColor = A; e.target.style.boxShadow = `0 0 0 3px ${A}22`; }}
                onBlur={(e) => { e.target.style.borderColor = colors.border; e.target.style.boxShadow = 'none'; }}
                placeholder={mode === 'remix' ? 'Décris la nouvelle version (ex : version house piano, plus lente…)' : mode === 'extend' ? 'Décris la suite (ex : ajoute un solo puis un dernier refrain)' : 'Décris ton morceau… ex : « un house piano entraînant, vocal féminin, pour le club »'}
                rows={3}
                style={{ ...inputStyle, fontSize: 16, resize: 'vertical' }}
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
                <button onClick={() => setShowOptions((v) => !v)} style={{ padding: '9px 16px', background: 'transparent', border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMuted, fontWeight: 700, fontSize: 13, cursor: 'pointer', transition: 'all 0.2s' }}>
                  {showOptions ? '−' : '+'} Options
                </button>
                <div style={{ flex: 1 }} />
                <button
                  onClick={handleGenerate}
                  disabled={generating || uploadingRef}
                  style={{
                    padding: '13px 28px', background: `linear-gradient(135deg, ${A}, #7fb92e)`, color: '#0a0a0a',
                    border: 'none', borderRadius: 12, fontWeight: 800, fontSize: 15, cursor: (generating || uploadingRef) ? 'default' : 'pointer',
                    opacity: (generating || uploadingRef) ? 0.7 : 1, boxShadow: `0 8px 24px ${A}45`, transition: 'transform 0.15s',
                    display: 'flex', alignItems: 'center', gap: 8,
                  }}
                  onMouseEnter={(e) => { if (!generating && !uploadingRef) e.currentTarget.style.transform = 'translateY(-1px)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; }}
                >
                  {generating ? 'Génération…' : mode === 'remix' ? <> {Ic.shuffle(16)} Remixer</> : mode === 'extend' ? <> {Ic.plus(16)} Étendre</> : <> {Ic.music(16)} Générer</>}
                </button>
              </div>

              {showOptions && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16, paddingTop: 16, borderTop: `1px solid ${colors.border}` }}>
                  {(mode === 'remix' || mode === 'extend') && (
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 800, color: colors.textMuted, display: 'block', marginBottom: 6 }}>
                        {mode === 'remix' ? 'Piste à remixer (MP3/WAV/FLAC, max 40 Mo)' : 'Morceau à étendre'}
                      </label>
                      <input type="file" accept="audio/*" onChange={handleFileChange} style={{ fontSize: 13, color: colors.textMuted }} />
                      {uploadingRef && <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6 }}>Upload…</div>}
                      {refUrl && !uploadingRef && <div style={{ fontSize: 12, color: A, marginTop: 6, fontWeight: 700 }}>✓ Piste prête ({refFile?.name || 'réutilisée'})</div>}
                    </div>
                  )}

                  <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags : house, piano, female vocalist…" style={{ ...inputStyle, fontSize: 13 }} />

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, cursor: 'pointer', width: 'fit-content' }}>
                    <input type="checkbox" checked={instrumental} onChange={(e) => setInstrumental(e.target.checked)} style={{ width: 16, height: 16, accentColor: A, cursor: 'pointer' }} />
                    Instrumental
                  </label>

                  {mode === 'generate' && !instrumental && (
                    <textarea value={lyrics} onChange={(e) => setLyrics(e.target.value)} placeholder={'[Verse]\nTes paroles…\n\n[Chorus]\n…'} rows={5} style={{ ...inputStyle, fontSize: 13, resize: 'vertical', fontFamily: 'monospace' }} />
                  )}
                </div>
              )}

              {error && <div style={{ fontSize: 13, color: '#ff5c7a', fontWeight: 700, marginTop: 14 }}>⚠️ {error}</div>}
            </div>

            {/* PROJETS */}
            <div style={{ marginTop: 32, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 19, fontWeight: 900, margin: 0, letterSpacing: '-0.4px' }}>Tes morceaux</h2>
                <p style={{ fontSize: 12, color: colors.textMuted, margin: '4px 0 0 0' }}>Reprends, télécharge ou supprime.</p>
              </div>
              {projects.length > 0 && <span style={{ fontSize: 12, fontWeight: 800, color: colors.textSubtle }}>{projects.length} morceau{projects.length > 1 ? 'x' : ''}</span>}
            </div>

            {projects.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: colors.textMuted, background: colors.panelBg, borderRadius: 16, border: `1px dashed ${colors.border}`, fontSize: 13, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <span style={{ color: colors.textSubtle }}>{Ic.music(26)}</span>
                Aucun projet pour le moment. Génère ton premier morceau !
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {projects.map((p) => (
                  <div key={p.id} style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 16, padding: 16, transition: 'border-color 0.2s', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <div style={{ width: 42, height: 42, borderRadius: 12, background: `linear-gradient(135deg, ${A}30, ${A}10)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: A }}>
                        {p.mode === 'remix' ? Ic.shuffle(18) : p.mode === 'extend' ? Ic.plus(18) : Ic.music(18)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 800, color: colors.textMain, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.title}</div>
                        <div style={{ fontSize: 11, color: colors.textMuted, marginTop: 2 }}>{new Date(p.created_at).toLocaleDateString('fr-FR')} · {new Date(p.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <a href={p.audio_url} target="_blank" rel="noreferrer" download title="Télécharger" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, color: A, border: `1px solid ${A}40`, borderRadius: 10 }}>{Ic.download(15)}</a>
                        <button onClick={() => resumeProject(p)} title="Reprendre" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, color: colors.textMain, background: 'transparent', border: `1px solid ${colors.border}`, borderRadius: 10, cursor: 'pointer' }}>{Ic.refresh(15)}</button>
                        <button onClick={() => deleteProject(p.id)} title="Supprimer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, color: '#ff5c7a', background: 'transparent', border: `1px solid #ff5c7a40`, borderRadius: 10, cursor: 'pointer' }}>{Ic.trash(15)}</button>
                      </div>
                    </div>
                    <audio controls style={{ width: '100%' }} src={p.audio_url} preload="none" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* COLONNE DROITE */}
          <div style={{ position: 'sticky', top: 24 }}>
            <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 20, padding: 28, textAlign: 'center', minHeight: 360, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: isDark ? '0 20px 50px rgba(0,0,0,0.45)' : '0 20px 50px rgba(20,21,26,0.06)' }}>
              <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 2, color: colors.textSubtle, marginBottom: 24 }}>En cours de création</div>

              {!generating && !audioUrl && (
                <>
                  <div style={{ width: 140, height: 140, borderRadius: '50%', background: `radial-gradient(circle, ${A}22, transparent 70%)`, border: `2px dashed ${A}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: A, marginBottom: 20 }}>{Ic.music(48)}</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: colors.textMain }}>{modeLabel}</div>
                  <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 6, maxWidth: 240, lineHeight: 1.5 }}>Ton morceau apparaîtra ici une fois généré.</div>
                </>
              )}

              {generating && (
                <>
                  <div style={{ position: 'relative', width: 140, height: 140, marginBottom: 20 }}>
                    <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `3px solid ${A}30`, animation: 'ripple 2s infinite' }} />
                    <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `3px solid ${A}30`, animation: 'ripple 2s infinite 0.6s' }} />
                    <div style={{ position: 'absolute', inset: 16, borderRadius: '50%', background: `linear-gradient(135deg, ${A}, ${A}70)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0a0a0a', boxShadow: `0 0 50px ${A}60` }}>{Ic.wave(40)}</div>
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: colors.textMain }}>Génération en cours…</div>
                  <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 6 }}>{status}</div>
                  <div style={{ fontSize: 11, color: colors.textSubtle, marginTop: 4 }}>Ça arrive dans ~1-2 min</div>
                </>
              )}

              {audioUrl && (
                <>
                  <div style={{ width: 140, height: 140, borderRadius: '50%', background: `radial-gradient(circle, ${A}30, transparent 70%)`, border: `2px solid ${A}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: A, marginBottom: 20, boxShadow: `0 0 40px ${A}40` }}>{Ic.check(48)}</div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: A, marginBottom: 16 }}>Morceau prêt</div>
                  <audio controls autoPlay style={{ width: '100%' }} src={audioUrl} />
                  <a href={audioUrl} target="_blank" rel="noreferrer" download style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 16, padding: '12px 24px', background: `linear-gradient(135deg, ${A}, #7fb92e)`, color: '#0a0a0a', borderRadius: 12, fontWeight: 800, fontSize: 13, textDecoration: 'none', boxShadow: `0 8px 24px ${A}45` }}>{Ic.download(15)} Télécharger</a>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulseDot { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(0.8); } }
        @keyframes ripple { 0% { transform: scale(0.85); opacity: 1; } 100% { transform: scale(1.35); opacity: 0; } }
      `}</style>
    </div>
  );
};
