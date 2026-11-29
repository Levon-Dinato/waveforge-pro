// src/pages/TvPage.tsx
// ELEKTRAQ TV : chaîne vidéo en continu, écran 16:9 intégré au site.
import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { PageMeta } from '../components/PageMeta';
import { useIsMobile } from '../hooks/useIsMobile';

const getYoutubeId = (url: string): string => {
  if (!url) return '';
  if (url.includes('youtu.be/')) return url.split('youtu.be/')[1].split('?')[0];
  if (url.includes('shorts/')) return url.split('shorts/')[1].split('?')[0];
  if (url.includes('watch?v=')) return url.split('watch?v=')[1].split('&')[0];
  if (url.includes('/embed/')) return url.split('/embed/')[1].split('?')[0];
  return '';
};

const getVideoUrlInfo = (url: string) => {
  if (!url) return { type: 'unknown', src: '' };
  if (url.match(/\.(mp4|webm|ogg)$/i)) return { type: 'video', src: url };
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    return { type: 'youtube', videoId: getYoutubeId(url) };
  }
  if (url.includes('tiktok.com')) {
    const match = url.match(/\/video\/(\d+)/);
    if (match) return { type: 'iframe', src: `https://www.tiktok.com/player/v1/${match[1]}` };
  }
  return { type: 'iframe', src: url };
};

export const TvPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { t } = useTranslation();
  const isMobile = useIsMobile(768);
  const headerOffset = isAdmin ? 144 : 116;
  const [clips, setClips] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(true);
  const [showManager, setShowManager] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const [screenSize, setScreenSize] = useState({ w: 0, h: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const ytRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<any>(null);
  const [ytReady, setYtReady] = useState(false);

  const colors = {
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#9e9e9e' : '#666666',
    border: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)',
    panelBg: isDark ? '#121216' : '#ffffff',
  };

  const fetchClips = async () => {
    try {
      const { data } = await supabase.from('tv_videos').select('*').order('created_at', { ascending: true });
      if (data && data.length > 0) {
        const shuffled = [...data];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        setClips(shuffled);
        setCurrentIndex(Math.floor(Math.random() * shuffled.length));
      } else {
        setClips(data || []);
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchClips().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    const update = () => setScreenSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  // Contrôles éphémères : disparaissent après 3 s, réapparaissent au mouvement
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = () => {
      setControlsVisible(true);
      clearTimeout(timer);
      timer = setTimeout(() => setControlsVisible(false), 3000);
    };
    timer = setTimeout(() => setControlsVisible(false), 3000);
    const events = ['mousemove', 'mousedown', 'touchstart', 'keydown'] as const;
    events.forEach((ev) => window.addEventListener(ev, show));
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, show));
    };
  }, []);

  const currentClip = clips[currentIndex];
  const currentInfo = currentClip ? getVideoUrlInfo(currentClip.video_url) : null;

  const nextTrack = () => {
    if (clips.length) setCurrentIndex((p) => (p + 1) % clips.length);
  };
  const nextTrackRef = useRef(nextTrack);
  nextTrackRef.current = nextTrack;

  // Charge l'API YouTube IFrame (une seule fois)
  useEffect(() => {
    const w = window as any;
    if (w.YT && w.YT.Player) { setYtReady(true); return; }
    w.onYouTubeIframeAPIReady = () => setYtReady(true);
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
  }, []);

  // Lecteur YouTube : crée le player une seule fois, charge la vidéo courante et enchaîne à la fin
  useEffect(() => {
    if (!ytReady) return;
    const isYoutube = currentInfo?.type === 'youtube';
    if (!isYoutube || !currentClip || !ytRef.current) {
      if (ytPlayerRef.current) { try { ytPlayerRef.current.destroy(); } catch {} ytPlayerRef.current = null; }
      return;
    }
    const videoId = getYoutubeId(currentClip.video_url);
    if (!videoId) return;

    if (ytPlayerRef.current) {
      try { ytPlayerRef.current.loadVideoById(videoId); } catch {}
      return;
    }

    const player = new (window as any).YT.Player(ytRef.current, {
      videoId,
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, controls: 0, modestbranding: 1, iv_load_policy: 3 },
      events: {
        onReady: (e: any) => { try { e.target.playVideo(); } catch {} },
        onStateChange: (e: any) => { if (e.data === 0) nextTrackRef.current(); },
      },
    });
    ytPlayerRef.current = player;
  }, [ytReady, currentClip?.id]);

  // Détruit le player au démontage
  useEffect(() => {
    return () => {
      if (ytPlayerRef.current) { try { ytPlayerRef.current.destroy(); } catch {} ytPlayerRef.current = null; }
    };
  }, []);

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(!v.muted);
  };

  const toggleFullscreen = () => {
    const el = screenRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      el.requestFullscreen?.();
    }
  };

  const addVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    setAdding(true);
    const { error } = await supabase.from('tv_videos').insert({ title: newTitle.trim() || t('tvPage.clip'), video_url: newUrl.trim() });
    if (!error) {
      setNewTitle(''); setNewUrl('');
      await fetchClips();
    } else {
      alert(t('tvPage.errorPrefix') + error.message);
    }
    setAdding(false);
  };

  const removeVideo = async (id: string) => {
    await supabase.from('tv_videos').delete().eq('id', id);
    await fetchClips();
    setCurrentIndex(0);
  };

  const btn = {
    background: 'rgba(0,0,0,0.45)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)',
    borderRadius: 40, padding: '9px 16px', fontSize: 13, fontWeight: 800, cursor: 'pointer',
    backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', gap: 7,
  } as const;

  const inputStyle = {
    width: '100%', padding: '11px', background: isDark ? 'rgba(255,255,255,0.06)' : '#f3f4f6',
    border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain, fontSize: 14, outline: 'none', boxSizing: 'border-box' as const,
  };

  // Zoom du recadrage (1 = aucune coupe, >1 = rogne le haut/bas pour cacher les liens YouTube)
  const zoom = isMobile ? 1 : 1.25;
  const videoAspect = 16 / 9;
  const iframeStyle: React.CSSProperties = { position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', border: 'none' };
  if (screenSize.w && screenSize.h) {
    const containerAspect = screenSize.w / screenSize.h;
    if (containerAspect > videoAspect) {
      iframeStyle.width = screenSize.w * zoom;
      iframeStyle.height = (screenSize.w / videoAspect) * zoom;
    } else {
      iframeStyle.height = screenSize.h * zoom;
      iframeStyle.width = (screenSize.h * videoAspect) * zoom;
    }
  } else {
    iframeStyle.width = '100%';
    iframeStyle.height = '100%';
  }

  return (
    <div style={{ width: '100%', minHeight: `calc(100vh - ${headerOffset}px)`, color: colors.textMain, fontFamily: 'Inter, sans-serif' }}>
      <PageMeta title="ELEKTRAQ TV" description="La chaîne vidéo ELEKTRAQ en continu : les clips en boucle." image="og-tv.jpg" imageWidth={1920} imageHeight={1080} />

      <div style={{ width: '100%' }}>
        {/* ÉCRAN TV : plein écran dans la partie centrale */}
        <div ref={screenRef} style={{ position: 'relative', width: '100%', height: isMobile ? undefined : `calc(100vh - ${headerOffset}px)`, aspectRatio: isMobile ? '16 / 9' : undefined, borderRadius: isMobile ? 16 : 0, overflow: 'hidden', background: '#000', border: isMobile ? `1px solid ${colors.border}` : 'none', boxShadow: isDark ? '0 20px 60px rgba(0,0,0,0.5)' : '0 20px 50px rgba(0,0,0,0.12)' }}>
          {currentInfo?.type === 'video' && currentClip ? (
            <video
              key={currentClip.id}
              ref={videoRef}
              src={currentInfo.src}
              autoPlay
              muted={muted}
              playsInline
              controls
              onEnded={nextTrack}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : currentInfo?.type === 'youtube' && currentClip ? (
            <div ref={ytRef} className="yt-host" style={iframeStyle} />
          ) : currentInfo?.type === 'iframe' && currentClip ? (
            <iframe
              key={currentClip.id}
              src={currentInfo.src}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              style={iframeStyle}
              allowFullScreen
            />
          ) : null}

          {/* Voile dégradé */}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.05) 28%, rgba(0,0,0,0.05) 55%, rgba(0,0,0,0.7) 100%)', pointerEvents: 'none' }} />

          {/* Bandeau EN DIRECT */}
          <div style={{ position: 'absolute', top: 16, left: 16, display: 'flex', alignItems: 'center', gap: 9, zIndex: 10, opacity: controlsVisible ? 1 : 0, transition: 'opacity 0.4s ease' }}>
            <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#ff2d55', boxShadow: '0 0 10px #ff2d55', animation: 'tvPulse 1.5s infinite' }} />
            <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: '2px', color: '#fff' }}>EN DIRECT</span>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#fff', opacity: 0.85 }}>ELEKTRAQ TV</span>
          </div>

          {/* Bouton gérer (admin) */}
          {isAdmin && (
            <button onClick={() => setShowManager(!showManager)} style={{ position: 'absolute', top: 12, right: 12, zIndex: 10, background: 'rgba(148,199,72,0.25)', color: '#fff', border: '1px solid rgba(148,199,72,0.5)', borderRadius: 40, padding: '8px 14px', fontSize: 12, fontWeight: 800, cursor: 'pointer', backdropFilter: 'blur(8px)', opacity: controlsVisible ? 1 : 0, pointerEvents: controlsVisible ? 'auto' : 'none', transition: 'opacity 0.4s ease' }}>
              ⚙ {t('tvPage.manage')}
            </button>
          )}

          {/* Contrôles */}
          <div style={{ position: 'absolute', bottom: 14, right: 14, display: 'flex', gap: 8, zIndex: 10, opacity: controlsVisible ? 1 : 0, pointerEvents: controlsVisible ? 'auto' : 'none', transition: 'opacity 0.4s ease' }}>
            {currentInfo?.type === 'video' && (
              <button onClick={toggleMute} style={{ ...btn, background: muted ? 'rgba(148,199,72,0.3)' : 'rgba(0,0,0,0.45)' }} title={muted ? t('tvPage.unmute') : t('tvPage.mute')}>
                {muted ? '🔇' : '🔊'}
              </button>
            )}
            <button onClick={toggleFullscreen} style={btn} title={isFullscreen ? t('tvPage.exitFullscreen') : t('tvPage.fullscreen')}>
              {isFullscreen ? '🗗' : '⛶'}
            </button>
          </div>

          {/* États */}
          {loading && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 20, background: '#000' }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#fff', opacity: 0.7 }}>{t('tvPage.loading')}</span>
            </div>
          )}
          {!loading && clips.length === 0 && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 20 }}>
              <div style={{ textAlign: 'center', maxWidth: 380, padding: 24, color: '#fff' }}>
                <div style={{ fontSize: 38, marginBottom: 10 }}>📺</div>
                <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>{t('tvPage.noVideos')}</div>
                <div style={{ fontSize: 13, opacity: 0.7 }}>{t('tvPage.noVideosHint')}</div>
              </div>
            </div>
          )}
        </div>

        {/* Panneau de gestion (admin) — overlay au-dessus de l'écran */}
        {isAdmin && showManager && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, backdropFilter: 'blur(4px)' }}>
            <div style={{ width: '100%', maxWidth: 640, maxHeight: '85%', overflowY: 'auto', background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 14, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{t('tvPage.manageTitle')}</h2>
              <button onClick={() => setShowManager(false)} style={{ background: 'transparent', border: 'none', color: colors.textMuted, fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>

            <form onSubmit={addVideo} style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
              <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder={t('tvPage.clipTitlePlaceholder')} style={inputStyle} />
              <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder={t('tvPage.urlPlaceholder')} style={inputStyle} required />
              <button type="submit" disabled={adding} style={{ padding: '11px', background: '#94c748', color: '#000', border: 'none', borderRadius: 8, fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>
                {adding ? t('tvPage.adding') : t('tvPage.add')}
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {clips.map((clip) => (
                <div key={clip.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', borderRadius: 8 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{clip.title}</div>
                    <div style={{ fontSize: 11, color: colors.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{clip.video_url}</div>
                  </div>
                  <button onClick={() => removeVideo(clip.id)} style={{ background: 'rgba(255,45,85,0.15)', border: 'none', color: '#ff5c7a', borderRadius: 6, padding: '6px 10px', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>{t('tvPage.delete')}</button>
                </div>
              ))}
              {clips.length === 0 && <div style={{ textAlign: 'center', color: colors.textMuted, padding: 16 }}>{t('tvPage.noVideosList')}</div>}
            </div>
            </div>
          </div>
        )}
      </div>

      <style>{`@keyframes tvPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } } .yt-host iframe { width: 100% !important; height: 100% !important; }`}</style>
    </div>
  );
};
