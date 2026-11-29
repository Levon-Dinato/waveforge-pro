// src/pages/SubmitPage.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { parseBlob } from 'music-metadata-browser';
import { supabase, AUDIO_BUCKET } from '../lib/supabase';
import { audioBufferToWav } from '../audio/wavEncoder';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const GENRES = [
  'House', 'Deep House', 'Tech House', 'Techno', 'Afro House', 'Melodic Techno',
  'Progressive House', 'Electro', 'Dance', 'EDM', 'Trance', 'Disco', 'Funk',
  'Hip-Hop', 'Rap', 'Trap', 'Drum & Bass', 'Reggaeton', 'Latin', 'Pop', 'Remix', 'Autre',
];

const PLATFORMS = [
  { key: 'spotify', label: 'Spotify', placeholder: 'https://open.spotify.com/track/...' },
  { key: 'apple', label: 'Apple Music', placeholder: 'https://music.apple.com/...' },
  { key: 'soundcloud', label: 'SoundCloud', placeholder: 'https://soundcloud.com/...' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/watch?v=...' },
  { key: 'beatport', label: 'Beatport', placeholder: 'https://www.beatport.com/track/...' },
] as const;

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-+/g, '-');

export const SubmitPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const isDark = theme === 'dark';

  const [form, setForm] = useState({
    title: '', artist: profile?.username || '', genre: '', bpm: '', song_key: '', description: '', tags: '',
  });
  const [links, setLinks] = useState<Record<string, string>>({ spotify: '', apple: '', soundcloud: '', youtube: '', beatport: '' });
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [isDownloadable, setIsDownloadable] = useState(true);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ title: string; smartUrl: string | null } | null>(null);

  const colors = {
    bg: isDark ? '#05050a' : '#f5f5f7',
    panelBg: isDark ? '#121212' : '#ffffff',
    inputBg: isDark ? '#0a0a0a' : '#f3f4f6',
    border: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)',
    textMain: isDark ? '#ffffff' : '#111111',
    textMuted: isDark ? 'rgba(255,255,255,0.6)' : '#666666',
    textSoft: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)',
  };

  const set = (k: string, v: string) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleAudioFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const MAX_SIZE = 60 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      alert('Fichier trop volumineux (60 Mo maximum).');
      e.target.value = '';
      return;
    }
    if (!/\.(mp3|wav|flac|m4a|aac|ogg)$/i.test(file.name)) {
      alert('Format non supporté (MP3, WAV, FLAC, M4A, AAC, OGG).');
      e.target.value = '';
      return;
    }
    setAudioFile(file);

    const nameNoExt = file.name.replace(/\.[^/.]+$/, '');
    let guessArtist = '';
    let guessTitle = nameNoExt;
    if (nameNoExt.includes(' - ')) {
      const parts = nameNoExt.split(' - ');
      guessArtist = parts[0].trim();
      guessTitle = parts.slice(1).join(' - ').trim();
    }

    setForm((prev) => ({
      ...prev,
      title: prev.title || guessTitle,
      artist: prev.artist || guessArtist,
    }));

    try {
      const metadata = await parseBlob(file, { skipCovers: false });
      const { common, format } = metadata as any;
      setForm((prev) => ({
        ...prev,
        title: common.title || prev.title,
        artist: common.artist || prev.artist,
        genre: common.genre?.[0] || prev.genre,
        bpm: common.bpm ? String(Math.round(common.bpm)) : prev.bpm,
        song_key: common.key || prev.song_key,
      }));
      if (format?.duration && !isNaN(format.duration)) setDuration(Math.round(format.duration));

      if (common.picture && common.picture.length > 0) {
        const pic = common.picture[0];
        const dataArray = pic.data instanceof Uint8Array ? pic.data : new Uint8Array(pic.data as any);
        const mime = pic.format || 'image/jpeg';
        const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
        const blob = new Blob([dataArray as any], { type: mime });
        const cover = new File([blob], `cover-${Date.now()}.${ext}`, { type: mime });
        setCoverFile(cover);
        setCoverPreview(URL.createObjectURL(cover));
      }
    } catch (err) {
      console.warn('Tags ID3 illisibles', err);
    }
  };

  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { navigate('/auth'); return; }
    if (!audioFile) return alert('Sélectionne un fichier audio.');
    if (!rightsConfirmed) return alert('Tu dois confirmer détenir les droits de ce titre.');
    if (!form.title || !form.artist) return alert('Le titre et l\u2019artiste sont obligatoires.');

    setSubmitting(true);
    try {
      const audioExt = audioFile.name.split('.').pop() || 'mp3';
      const audioName = `${user.id}/${Date.now()}-audio.${audioExt}`;
      const { error: audioError } = await supabase.storage.from(AUDIO_BUCKET).upload(audioName, audioFile);
      if (audioError) throw audioError;
      const { data: audioUrlData } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(audioName);

      let coverUrl: string | null = null;
      if (coverFile) {
        const coverExt = coverFile.name.split('.').pop() || 'jpg';
        const coverName = `${user.id}/${Date.now()}-cover.${coverExt}`;
        const { error: coverError } = await supabase.storage.from(AUDIO_BUCKET).upload(coverName, coverFile);
        if (!coverError) {
          const { data: coverUrlData } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(coverName);
          coverUrl = coverUrlData.publicUrl;
        }
      }

      // Génère un aperçu 30s (WAV) pour l'écoute sans téléchargement
      let previewUrl: string | null = null;
      try {
        const arrayBuffer = await audioFile.arrayBuffer();
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(arrayBuffer);
        const previewLength = Math.min(Math.floor(decoded.sampleRate * 30), decoded.length);
        const previewBuffer = ctx.createBuffer(decoded.numberOfChannels, previewLength, decoded.sampleRate);
        for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
          previewBuffer.copyToChannel(decoded.getChannelData(ch).slice(0, previewLength), ch);
        }
        const wav = audioBufferToWav(previewBuffer);
        const previewBlob = new Blob([wav], { type: 'audio/wav' });
        const previewName = `${user.id}/${Date.now()}-preview.wav`;
        const { error: previewError } = await supabase.storage.from(AUDIO_BUCKET).upload(previewName, previewBlob, { contentType: 'audio/wav' });
        if (!previewError) {
          const { data: previewUrlData } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(previewName);
          previewUrl = previewUrlData.publicUrl;
        }
        ctx.close();
      } catch (err) {
        console.warn('Aperçu 30s non généré', err);
      }

      const purchaseUrl = links.beatport || links.apple || links.spotify || links.soundcloud || null;

      const { data: track, error: dbError } = await supabase
        .from('tracks')
        .insert({
          user_id: user.id,
          title: form.title,
          artist: form.artist,
          genre: form.genre || 'Inconnu',
          bpm: Number(form.bpm) || 0,
          song_key: form.song_key || null,
          audio_url: audioUrlData.publicUrl,
          preview_url: previewUrl,
          cover_url: coverUrl,
          purchase_url: purchaseUrl,
          description: form.description || null,
          tags: form.tags ? form.tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean) : null,
          is_downloadable: isDownloadable,
          in_radio: true,
          is_jingle: false,
          peaks: [],
          duration,
          likes_count: 0,
          downloads: 0,
          status: 'pending',
          rights_confirmed_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (dbError) throw dbError;

      // Smart link automatique (si au moins une plateforme est renseignée)
      let smartUrl: string | null = null;
      const hasLink = Object.values(links).some((v) => v && v.trim() !== '');
      if (hasLink) {
        const base = slugify(`${form.artist} ${form.title}`) || 'son';
        const slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
        const { error: linkError } = await supabase.from('smart_links').insert({
          user_id: user.id,
          title: form.title,
          slug,
          cover_url: coverUrl,
          spotify_url: links.spotify || null,
          apple_url: links.apple || null,
          soundcloud_url: links.soundcloud || null,
          youtube_url: links.youtube || null,
        });
        if (!linkError) smartUrl = `${window.location.origin}/link/${slug}`;
      }

      setDone({ title: form.title, smartUrl });
    } catch (err: any) {
      alert('Erreur : ' + (err.message || err));
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '12px 14px', background: colors.inputBg,
    border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain,
    outline: 'none', fontSize: 14,
  };
  const labelStyle: React.CSSProperties = { display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' };

  if (done) {
    return (
      <div style={{ maxWidth: 560, margin: '0 auto', padding: '60px 20px', color: colors.textMain, fontFamily: 'Inter, sans-serif', background: colors.bg, minHeight: '100vh' }}>
        <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 20, padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16, display: 'flex', justifyContent: 'center' }}><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></div>
          <h1 style={{ fontSize: 26, fontWeight: 900, margin: '0 0 8px' }}>Son soumis !</h1>
          <p style={{ color: colors.textMuted, margin: '0 0 28px' }}>« {done.title} » a bien été soumis. Il sera publié après validation par notre équipe.</p>

          {done.smartUrl ? (
            <div style={{ background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16, marginBottom: 20 }}>
              <div style={{ fontSize: 12, color: colors.textMuted, marginBottom: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>Ton Smart Link à partager</div>
              <div style={{ fontSize: 14, fontWeight: 600, wordBreak: 'break-all', marginBottom: 12 }}>{done.smartUrl}</div>
              <button
                onClick={() => { navigator.clipboard?.writeText(done.smartUrl!); alert('Lien copié !'); }}
                style={{ padding: '10px 20px', background: '#94c748', color: '#000', border: 'none', borderRadius: 8, fontWeight: 800, cursor: 'pointer', fontSize: 13 }}
              >
                Copier le lien
              </button>
            </div>
          ) : (
            <p style={{ color: colors.textSoft, fontSize: 13, marginBottom: 20 }}>
              Astuce : ajoute des liens Spotify / Apple Music / Beatport pour générer automatiquement un Smart Link partageable.
            </p>
          )}

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => { setDone(null); setAudioFile(null); setCoverFile(null); setCoverPreview(null); setForm({ title: '', artist: profile?.username || '', genre: '', bpm: '', song_key: '', description: '', tags: '' }); setLinks({ spotify: '', apple: '', soundcloud: '', youtube: '', beatport: '' }); setDuration(0); setRightsConfirmed(false); }} style={{ padding: '12px 24px', background: 'transparent', border: `1px solid ${colors.border}`, color: colors.textMain, borderRadius: 10, fontWeight: 800, cursor: 'pointer' }}>
              Soumettre un autre son
            </button>
            <Link to="/nouveautes" style={{ padding: '12px 24px', background: colors.textMain, color: colors.bg, borderRadius: 10, fontWeight: 800, textDecoration: 'none' }}>
              Voir les promos
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '40px 20px 80px', color: colors.textMain, fontFamily: 'Inter, sans-serif', background: colors.bg, minHeight: '100vh' }}>
      <div style={{ marginBottom: 32, borderBottom: `1px solid ${colors.border}`, paddingBottom: 20 }}>
        <div style={{ display: 'inline-block', background: 'rgba(148,199,72,0.12)', color: '#94c748', padding: '4px 12px', borderRadius: 20, fontSize: 11, fontWeight: 800, letterSpacing: '1.5px', textTransform: 'uppercase', marginBottom: 12 }}>
          Record Pool
        </div>
        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)', fontWeight: 900, letterSpacing: '-0.03em', margin: '0 0 8px' }}>
          Soumettre un <span style={{ color: '#94c748' }}>son</span>
        </h1>
        <p style={{ color: colors.textMuted, margin: 0, maxWidth: 620, lineHeight: 1.6 }}>
          Upload ton titre, il sera proposé aux DJs du réseau. Ajoute tes liens Spotify / Apple Music / Beatport pour générer un Smart Link partageable et orienter vers les plateformes légales.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
          {/* COLONNE GAUCHE : fichier + métadonnées */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <label style={labelStyle}>Fichier audio *</label>
              <input type="file" accept="audio/*" onChange={handleAudioFile} style={{ ...inputStyle, padding: '20px 14px' }} />
              {audioFile && <p style={{ fontSize: 12, color: '#94c748', marginTop: 6 }}>{audioFile.name}</p>}
            </div>

            <div>
              <label style={labelStyle}>Pochette (cover)</label>
              <input type="file" accept="image/*" onChange={handleCoverFile} style={{ ...inputStyle, padding: '20px 14px' }} />
            </div>

            <div>
              <label style={labelStyle}>Titre *</label>
              <input value={form.title} onChange={(e) => set('title', e.target.value)} style={inputStyle} placeholder="Nom du morceau" />
            </div>
            <div>
              <label style={labelStyle}>Artiste *</label>
              <input value={form.artist} onChange={(e) => set('artist', e.target.value)} style={inputStyle} placeholder="Nom d'artiste" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div>
                <label style={labelStyle}>Genre</label>
                <select value={form.genre} onChange={(e) => set('genre', e.target.value)} style={inputStyle}>
                  <option value="">—</option>
                  {GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>BPM</label>
                <input value={form.bpm} onChange={(e) => set('bpm', e.target.value)} style={inputStyle} inputMode="numeric" placeholder="128" />
              </div>
              <div>
                <label style={labelStyle}>Clé</label>
                <input value={form.song_key} onChange={(e) => set('song_key', e.target.value)} style={inputStyle} placeholder="Am" />
              </div>
            </div>

            <div>
              <label style={labelStyle}>Description</label>
              <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} style={{ ...inputStyle, resize: 'vertical' }} placeholder="Une courte description pour les DJs..." />
            </div>
            <div>
              <label style={labelStyle}>Tags (séparés par des virgules)</label>
              <input value={form.tags} onChange={(e) => set('tags', e.target.value)} style={inputStyle} placeholder="club, summer, vocal" />
            </div>
          </div>

          {/* COLONNE DROITE : liens plateformes + aperçu */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 14, padding: 20 }}>
              <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 4 }}>Liens d'écoute & d'achat</div>
              <div style={{ fontSize: 12, color: colors.textSoft, marginBottom: 16 }}>Génère automatiquement un Smart Link si tu renseignes au moins une plateforme.</div>
              {PLATFORMS.map((p) => (
                <div key={p.key} style={{ marginBottom: 12 }}>
                  <label style={labelStyle}>{p.label}</label>
                  <input
                    value={links[p.key]}
                    onChange={(e) => setLinks((prev) => ({ ...prev, [p.key]: e.target.value }))}
                    style={inputStyle}
                    placeholder={p.placeholder}
                  />
                </div>
              ))}
            </div>

            {coverPreview && (
              <div style={{ textAlign: 'center' }}>
                <img src={coverPreview} alt="Aperçu de la pochette" style={{ width: 180, height: 180, objectFit: 'cover', borderRadius: 14, border: `1px solid ${colors.border}` }} />
              </div>
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
              <input type="checkbox" checked={isDownloadable} onChange={(e) => setIsDownloadable(e.target.checked)} style={{ width: 18, height: 18 }} />
              Autoriser le téléchargement par les DJs
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5, fontWeight: 700, cursor: 'pointer', color: rightsConfirmed ? colors.textMain : colors.textMuted }}>
              <input type="checkbox" checked={rightsConfirmed} onChange={(e) => setRightsConfirmed(e.target.checked)} style={{ width: 18, height: 18 }} />
              Je certifie détenir les droits (ou être autorisé) à diffuser ce titre et j'accepte les CGU. *
            </label>
          </div>
        </div>

        <div style={{ marginTop: 32, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="submit"
            disabled={submitting}
            style={{ padding: '16px 40px', background: '#94c748', color: '#000', border: 'none', borderRadius: 12, fontWeight: 800, fontSize: 15, cursor: submitting ? 'wait' : 'pointer', letterSpacing: '0.3px', boxShadow: '0 10px 30px rgba(148,199,72,0.3)' }}
          >
            {submitting ? 'Envoi en cours…' : 'Soumettre le son'}
          </button>
          <button type="button" onClick={() => navigate('/nouveautes')} style={{ padding: '16px 24px', background: 'transparent', border: `1px solid ${colors.border}`, color: colors.textMuted, borderRadius: 12, fontWeight: 700, cursor: 'pointer', fontSize: 14 }}>
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
};
