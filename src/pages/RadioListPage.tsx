// src/pages/RadioListPage.tsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useTheme } from '../contexts/ThemeContext';
import { useIsMobile } from '../hooks/useIsMobile';
import { PageMeta } from '../components/PageMeta';
import { useTranslation } from 'react-i18next';

interface ArtistRadio {
  id: string;
  username: string;
  avatar_url: string | null;
  tracks_count: number;
}

export const RadioListPage: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isMobile = useIsMobile(768);
  const { t } = useTranslation();

  const [artists, setArtists] = useState<ArtistRadio[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const colors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#888888' : '#666666',
    border: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
    panelBg: isDark ? 'rgba(20,20,25,0.6)' : 'rgba(255,255,255,0.7)',
    accent: '#94c748',
  };

  useEffect(() => {
    const fetchRadios = async () => {
      const { data: profiles, error: profError } = await supabase
        .from('profiles')
        .select('id, username, avatar_url, is_premium')
        .eq('is_premium', true);

      if (profError) {
        console.error("Erreur chargement profils:", profError);
        setLoading(false);
        return;
      }

      const { data: tracks, error: trackError } = await supabase
        .from('tracks')
        .select('user_id, status');

      if (trackError) {
        console.error("Erreur chargement tracks:", trackError);
        setLoading(false);
        return;
      }

      const trackCounts: Record<string, number> = {};
      if (tracks) {
        tracks.filter(t => t.status !== 'pending' && t.status !== 'rejected').forEach(t => {
          if (t.user_id) {
            trackCounts[t.user_id] = (trackCounts[t.user_id] || 0) + 1;
          }
        });
      }

      const validArtists = (profiles || [])
        .map(p => ({
          id: p.id,
          username: p.username,
          avatar_url: p.avatar_url,
          tracks_count: trackCounts[p.id] || 0
        }))
        .filter(p => p.tracks_count > 0)
        .sort((a, b) => b.tracks_count - a.tracks_count);

      setArtists(validArtists);
      setLoading(false);
    };

    fetchRadios();
  }, []);

  const handleCopyLink = (e: React.MouseEvent, username: string) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/radio/${username}`;
    navigator.clipboard.writeText(url);
    setCopiedId(username);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) return <div style={{ color: colors.textMain, background: colors.bg, minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>{t('radioList.loading')}</div>;

  return (
    <div style={{ background: colors.bg, minHeight: '100vh', color: colors.textMain, fontFamily: 'Inter, sans-serif', padding: isMobile ? '20px' : '40px' }}>
      <PageMeta title="Toutes les radios" description="Écoutez les radios des DJs indépendants inscrits sur ELEKTRAQ." />
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <h1 style={{ fontSize: isMobile ? '2rem' : '3rem', fontWeight: 900, margin: '0 0 16px 0', letterSpacing: '-1px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <svg width={isMobile ? 26 : 34} height={isMobile ? 26 : 34} viewBox="0 0 24 24" fill="none" stroke="#94c748" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="2"></circle>
              <path d="M16.24 7.76a6 6 0 0 1 0 8.49"></path>
              <path d="M7.76 16.24a6 6 0 0 1 0-8.49"></path>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
              <path d="M4.93 19.07a10 10 0 0 1 0-14.14"></path>
            </svg>
            {t('radioList.title')}
          </h1>
          <p style={{ color: colors.textMuted, fontSize: 16 }}>
            {t('radioList.subtitle')}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(280px, 1fr))', gap: 24 }}>
          {artists.map((artist) => (
            <div key={artist.id} style={{ background: colors.panelBg, backdropFilter: 'blur(20px)', border: `1px solid ${colors.border}`, borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', transition: 'transform 0.2s', position: 'relative' }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-5px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <button onClick={(e) => handleCopyLink(e, artist.username)} style={{ position: 'absolute', top: 16, right: 16, background: 'transparent', border: 'none', color: copiedId === artist.username ? '#94c748' : colors.textMuted, cursor: 'pointer', transition: 'all 0.2s' }} title={t('radioList.copy_link')}>
                {copiedId === artist.username ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
                )}
              </button>

              <div style={{ width: 100, height: 100, borderRadius: '50%', background: artist.avatar_url ? `url(${artist.avatar_url}) center/cover` : colors.border, border: `1px solid ${colors.border}`, marginBottom: 16 }} />
              
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: colors.accent, animation: 'pulse 1.5s infinite' }} />
                <span style={{ fontSize: 10, fontWeight: 800, color: colors.accent, letterSpacing: '1px' }}>{t('radioList.live')}</span>
              </div>

              <h3 style={{ fontSize: 20, fontWeight: 800, margin: '0 0 4px 0' }}>{artist.username}</h3>
              <p style={{ fontSize: 13, color: colors.textMuted, margin: '0 0 20px 0' }}>{artist.tracks_count} {t('radioList.tracks')}</p>

              <Link to={`/radio/${artist.username}`} style={{ width: '100%', padding: '12px', background: '#94c748', color: '#000', border: 'none', borderRadius: 30, fontWeight: 800, fontSize: 14, textDecoration: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
                {t('radioList.listen')}
              </Link>
            </div>
          ))}
        </div>

        {artists.length === 0 && (
          <div style={{ textAlign: 'center', color: colors.textMuted, padding: 60 }}>
            {t('radioList.empty')}
          </div>
        )}
      </div>
      <style>{`@keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.4; } 100% { opacity: 1; } }`}</style>
    </div>
  );
};