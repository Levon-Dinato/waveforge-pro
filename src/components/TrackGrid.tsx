// src/components/TrackGrid.tsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { usePlayer } from '../contexts/PlayerContext';
import { useAuth } from '../contexts/AuthContext';

export interface Track {
  id: string;
  title: string;
  artist: string;
  cover_url: string | null;
  audio_url: string;
  genre: string;
  bpm: number;
  plays: number;
  likes_count: number;
  comments_count: number; // ✅ NOUVEAU
  duration: number;
  profiles?: { username: string } | null;
  user_id: string;
}

interface TrackGridProps {
  tracks: Track[];
  onPlay: (track: Track) => void;
}

const Icons = {
  play: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>,
  pause: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>,
  playSmall: <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>,
  heart: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>,
  comment: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>,
  headphone: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"></path><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"></path></svg>,
  download: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>,
  share: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>,
};

export const TrackGrid: React.FC<TrackGridProps> = ({ tracks, onPlay }) => {
  const { theme } = useTheme();
  const { currentTrack, isPlaying } = usePlayer();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const isDark = theme === 'dark';
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const colors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    cardBg: isDark ? 'rgba(255,255,255,0.03)' : '#ffffff',
    cardBorder: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#a1a1aa' : '#666666',
    accent: '#ffffff',
    tagBg: isDark ? 'rgba(255,255,255,0.05)' : '#f3f4f6',
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num?.toString() || '0';
  };

  const handleDownload = (e: React.MouseEvent, track: Track) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) { alert('🔒 Connecte-toi pour télécharger.'); navigate('/auth'); return; }
    if (!profile?.is_premium) { alert('⭐ Le téléchargement est réservé aux membres Premium.'); navigate('/premium'); return; }
    const filename = `${track.artist} - ${track.title}.mp3`;
    fetch(track.audio_url)
      .then((r) => r.blob())
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
      })
      .catch(() => window.open(track.audio_url, '_blank'));
  };

  const handleShare = async (e: React.MouseEvent, track: Track) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/track/${track.id}`;
    const text = `Écoute « ${track.title} » sur ELEKTRAQ`;

    if (navigator.share) {
      try { await navigator.share({ title: `${track.title} — ${track.artist}`, text, url }); return; } catch { /* annulé */ }
    }

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(track.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  if (!tracks || tracks.length === 0) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: colors.textMuted, border: `1px dashed ${colors.cardBorder}`, borderRadius: 16 }}>
        Aucun son disponible pour le moment.
      </div>
    );
  }

  return (
    <div style={{ 
      display: 'grid', 
      gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', 
      gap: 20 
    }}>
      {tracks.map((track) => {
        const isCurrent = currentTrack?.id === track.id && isPlaying;

        return (
          <Link 
            key={track.id} 
            to={`/track/${track.id}`}
            style={{ textDecoration: 'none' }}
          >
            <div 
              style={{ 
                background: colors.cardBg, 
                border: `1px solid ${colors.cardBorder}`, 
                borderRadius: 16, 
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                transition: 'all 0.3s ease',
                position: 'relative',
                overflow: 'hidden'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.borderColor = colors.accent;
                e.currentTarget.style.boxShadow = `0 10px 30px ${colors.accent}15`;
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.borderColor = colors.cardBorder;
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              
              {/* IMAGE DE COUVERTURE */}
              <div style={{ 
                width: '100%', 
                aspectRatio: '1', 
                borderRadius: 12, 
                background: track.cover_url ? `url(${track.cover_url}) center/cover` : colors.tagBg, 
                position: 'relative',
                overflow: 'hidden'
              }}>
                {/* BOUTON PLAY AU SURVOL */}
                <div 
                  onClick={(e) => { e.preventDefault(); onPlay(track); }}
                  style={{ 
                    position: 'absolute', inset: 0, 
                    background: 'rgba(0,0,0,0.4)', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    opacity: 0, transition: 'opacity 0.2s',
                    backdropFilter: 'blur(2px)'
                  }}
                  onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                  onMouseLeave={e => e.currentTarget.style.opacity = isCurrent ? '1' : '0'}
                >
                  <div style={{ 
                    width: 48, height: 48, borderRadius: '50%', 
                    background: isCurrent ? colors.accent : '#ffffff', 
                    color: '#000', 
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: isCurrent ? `0 0 20px ${colors.accent}` : '0 4px 15px rgba(0,0,0,0.2)'
                  }}>
                    {isCurrent ? Icons.pause : Icons.play}
                  </div>
                </div>

                {/* BADGE SI LE SON EST EN COURS DE LECTURE */}
                {isCurrent && (
                  <div style={{ 
                    position: 'absolute', top: 8, left: 8, 
                    background: colors.accent, color: '#000', 
                    padding: '2px 8px', borderRadius: 20, 
                    fontSize: 10, fontWeight: 900, textTransform: 'uppercase',
                    display: 'flex', alignItems: 'center', gap: 4
                  }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#000', animation: 'pulse 1s infinite' }} />
                    En cours
                  </div>
                )}
              </div>

              {/* INFOS DU SON */}
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: colors.textMain, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: 4 }}>
                  {track.title}
                </div>
                <div style={{ fontSize: 13, color: colors.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {track.artist || track.profiles?.username}
                </div>
              </div>

              {/* STATISTIQUES (Écoutes, Likes, Commentaires) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 'auto', paddingTop: 8, borderTop: `1px solid ${colors.cardBorder}` }}>
                
                {/* Écoutes */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: colors.textMuted, fontWeight: 600 }}>
                  {Icons.headphone}
                  {formatNumber(track.plays)}
                </div>

                {/* Likes */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: colors.textMuted, fontWeight: 600 }}>
                  {Icons.heart}
                  {formatNumber(track.likes_count)}
                </div>

                {/* ✅ COMMENTAIRES */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: colors.textMuted, fontWeight: 600 }}>
                  {Icons.comment}
                  {formatNumber(track.comments_count || 0)}
                </div>

                {/* ⬇️ Télécharger */}
                <button onClick={(e) => handleDownload(e, track)} title="Télécharger" style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: colors.textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 4 }} onMouseEnter={(e) => e.currentTarget.style.color = colors.textMain} onMouseLeave={(e) => e.currentTarget.style.color = colors.textMuted }>
                  {Icons.download}
                </button>

                {/* 🔗 Partager */}
                <button onClick={(e) => handleShare(e, track)} title="Partager" style={{ background: 'transparent', border: 'none', color: colors.textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 4 }} onMouseEnter={(e) => e.currentTarget.style.color = colors.textMain} onMouseLeave={(e) => e.currentTarget.style.color = colors.textMuted }>
                  {copiedId === track.id ? <span style={{ fontSize: 13, fontWeight: 900, color: '#4ade80', lineHeight: 1 }}>✓</span> : Icons.share}
                </button>

              </div>
            </div>
          </Link>
        );
      })}

      <style>{`
        @keyframes pulse {
          0% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(0.8); }
          100% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
};