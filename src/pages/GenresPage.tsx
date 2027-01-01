// src/pages/GenresPage.tsx
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { TrackGrid } from '../components/TrackGrid';
import type { Track } from '../components/TrackGrid';
import { useTheme } from '../contexts/ThemeContext'; // ✅ IMPORT DU THEME
import { usePlayer } from '../contexts/PlayerContext'; // ✅ LECTURE
import { PageMeta } from '../components/PageMeta';
import { useTranslation } from 'react-i18next';

export const GenresPage: React.FC = () => {

  const { theme } = useTheme(); // ✅ RÉCUPÉRATION DU THÈME
  const isDark = theme === 'dark';
  const { play } = usePlayer(); // ✅ LECTURE
  const { t } = useTranslation();

  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [genres, setGenres] = useState<string[]>([]);
  const [radarTracks, setRadarTracks] = useState<Track[]>([]);
  const [radarGenres, setRadarGenres] = useState<string[]>([]);
  const [selectedRadarGenre, setSelectedRadarGenre] = useState<string | null>(null);

  // ✅ PALETTE DE COULEURS DYNAMIQUES
  const colors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    panelBg: isDark ? '#1c1c1c' : '#ffffff',
    border: isDark ? '#2a2a2a' : '#e5e7eb',
    borderHover: isDark ? '#3a3a3a' : '#d1d5db',
    hoverBg: isDark ? '#222222' : '#f3f4f6',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#999999' : '#666666',
  };

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('tracks')
          .select('*')
          .or('is_jingle.is.null,is_jingle.eq.false')
          .or('is_private.is.null,is_private.eq.false')
          .not('user_id', 'is', null)
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (data) {
          setTracks(data.filter((t: any) => t.status !== 'pending' && t.status !== 'rejected') as Track[]);
          const uniqueGenres = Array.from(
            new Set(data.map((t: any) => (t.genre || 'Inconnu').trim()))
          ).sort() as string[];
          setGenres(uniqueGenres);
        }

        // ✅ NOUVEAUTÉS RADAR : sons sans user_id (sorties auto iTunes/Apple)
        const { data: radarData } = await supabase
          .from('tracks')
          .select('*')
          .or('is_jingle.is.null,is_jingle.eq.false')
          .or('is_private.is.null,is_private.eq.false')
          .is('user_id', null)
          .order('created_at', { ascending: false });

        if (radarData) {
          setRadarTracks(radarData.filter((t: any) => t.status !== 'pending' && t.status !== 'rejected') as Track[]);
          const uniqueRadarGenres = Array.from(
            new Set(radarData.map((t: any) => (t.genre || 'Inconnu').trim()))
          ).sort() as string[];
          setRadarGenres(uniqueRadarGenres);
        }
      } catch (err) {
        console.error("Erreur chargement genres:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredTracks = selectedGenre
    ? tracks.filter((t: any) => (t.genre || 'Inconnu').trim() === selectedGenre)
    : tracks;

  const filteredRadarTracks = selectedRadarGenre
    ? radarTracks.filter((t: any) => (t.genre || 'Inconnu').trim() === selectedRadarGenre)
    : radarTracks;

  // ✅ Lecture d'un morceau depuis la grille
  const handlePlay = (track: Track) => {
    // ✅ Promo embed / sans audio : la fiche titre joue l'extrait officiel
    if (!track.audio_url) { window.location.href = '/track/' + track.id; return; }

    play({
      id: track.id,
      title: track.title,
      artist: track.artist,
      audio_url: track.audio_url,
      preview_url: track.preview_url,
      cover_url: track.cover_url,
      user_id: track.user_id,
      duration: track.duration,
      bpm: track.bpm,
      genre: track.genre,
    });
  };

  if (loading) {
    return (
      <div style={{ padding: '40px 24px', color: colors.textMuted, fontFamily: 'Inter, sans-serif', background: colors.bg, minHeight: '100vh', transition: 'background 0.3s ease, color 0.3s ease' }}>
        {t('genres.loading')}
      </div>
    );
  }

  return (
    <div style={{ width: '100%', maxWidth: '100%', fontFamily: 'Inter, sans-serif', background: colors.bg, paddingBottom: 100, minHeight: '100vh', transition: 'background 0.3s ease' }}>
      
      <PageMeta title="Genres" description="Explorez les sons ELEKTRAQ par style musical : house, techno, hip-hop et plus." />

      {/* TITRE */}
      <div style={{ marginBottom: 32, padding: '0 24px' }}>
        <h1 style={{ 
          fontSize: 28, 
          fontWeight: 700, 
          margin: '0 0 8px 0',
          color: colors.textMain, // ✅ Couleur dynamique
          transition: 'color 0.3s ease'
        }}>
          {t('genres.title_a')} <span style={{ color: colors.textMain }}>{t('genres.title_b')}</span>
        </h1>
        <p style={{ 
          color: colors.textMuted, // ✅ Couleur dynamique
          fontSize: 14,
          margin: 0
        }}>
          {t('genres.subtitle')}
        </p>
      </div>

      {/* SECTION IMPORT DJ */}
      <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 20px 0', padding: '0 24px', color: colors.textMain }}>
        Import DJ
      </h2>

      {/* LISTE DES GENRES */}
      {!selectedGenre && (
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', 
          gap: 12,
          marginBottom: 40,
          padding: '0 24px',
        }}>
          {genres.map((genre) => {
            const count = tracks.filter((t: any) => (t.genre || 'Inconnu').trim() === genre).length;
            return (
              <button
                key={genre}
                onClick={() => setSelectedGenre(genre)}
                style={{
                  background: colors.panelBg, // ✅ Couleur dynamique
                  border: `1px solid ${colors.border}`, // ✅ Couleur dynamique
                  borderRadius: 6,
                  padding: '16px 20px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  color: colors.textMain, // ✅ Couleur dynamique
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = colors.hoverBg; // ✅ Couleur dynamique
                  e.currentTarget.style.borderColor = colors.borderHover; // ✅ Couleur dynamique
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = colors.panelBg;
                  e.currentTarget.style.borderColor = colors.border;
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>
                  {genre}
                </div>
                <div style={{ fontSize: 12, color: colors.textMuted }}> {/* ✅ Couleur dynamique */}
                  {count} {t('genres.tracks')}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* TRACKS DU GENRE SÉLECTIONNÉ */}
      {selectedGenre && (
        <div style={{ padding: '0 24px' }}>
          <button
            onClick={() => setSelectedGenre(null)}
            style={{
              background: colors.panelBg, // ✅ Couleur dynamique
              border: `1px solid ${colors.border}`, // ✅ Couleur dynamique
              color: colors.textMain, // ✅ Couleur dynamique
              padding: '8px 16px',
              borderRadius: 4,
              fontSize: 12,
              cursor: 'pointer',
              marginBottom: 24,
              fontWeight: 600,
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.background = colors.hoverBg}
            onMouseLeave={(e) => e.currentTarget.style.background = colors.panelBg}
          >
            {t('genres.back')}
          </button>

          <h2 style={{ 
            fontSize: 22, 
            fontWeight: 700, 
            margin: '0 0 8px 0',
            color: colors.textMain, // ✅ Couleur dynamique
          }}>
            {selectedGenre} <span style={{ color: colors.textMuted, fontWeight: 500, fontSize: 14 }}> {/* ✅ Couleur dynamique */}
              ({filteredTracks.length} {t('genres.tracks')})
            </span>
          </h2>
          <p style={{ color: colors.textMuted, fontSize: 13, marginBottom: 24 }}>
            {t('genres.recent', { genre: selectedGenre })}
          </p>

          <TrackGrid tracks={filteredTracks} onPlay={handlePlay} />
        </div>
      )}

      {/* === MODULE NOUVEAUTÉS RADAR === */}
      <div style={{ marginTop: 60, borderTop: `1px solid ${colors.border}`, padding: '32px 24px' }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px 0', color: colors.textMain }}>
          Découverte
        </h2>
        <p style={{ color: colors.textMuted, fontSize: 13, margin: '0 0 24px 0' }}>
          Explorez les dernières sorties.
        </p>

        {!selectedRadarGenre && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {radarGenres.map((genre) => {
              const count = radarTracks.filter((t: any) => (t.genre || 'Inconnu').trim() === genre).length;
              return (
                <button
                  key={genre}
                  onClick={() => setSelectedRadarGenre(genre)}
                  style={{
                    background: colors.panelBg,
                    border: `1px solid ${colors.border}`,
                    borderRadius: 6,
                    padding: '16px 20px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    color: colors.textMain,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = colors.hoverBg;
                    e.currentTarget.style.borderColor = colors.borderHover;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = colors.panelBg;
                    e.currentTarget.style.borderColor = colors.border;
                  }}
                >
                  <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>{genre}</div>
                  <div style={{ fontSize: 12, color: colors.textMuted }}>{count} {t('genres.tracks')}</div>
                </button>
              );
            })}
          </div>
        )}

        {selectedRadarGenre && (
          <div>
            <button
              onClick={() => setSelectedRadarGenre(null)}
              style={{
                background: colors.panelBg,
                border: `1px solid ${colors.border}`,
                color: colors.textMain,
                padding: '8px 16px',
                borderRadius: 4,
                fontSize: 12,
                cursor: 'pointer',
                marginBottom: 24,
                fontWeight: 600,
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = colors.hoverBg}
              onMouseLeave={(e) => e.currentTarget.style.background = colors.panelBg}
            >
              {t('genres.back')}
            </button>

            <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 8px 0', color: colors.textMain }}>
              {selectedRadarGenre} <span style={{ color: colors.textMuted, fontWeight: 500, fontSize: 14 }}>({filteredRadarTracks.length} {t('genres.tracks')})</span>
            </h2>

            <TrackGrid tracks={filteredRadarTracks} onPlay={handlePlay} />
          </div>
        )}
      </div>

    </div>
  );
};