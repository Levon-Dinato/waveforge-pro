// src/pages/TvPage.tsx
// ELEKTRAQ TV : chaîne vidéo en continu, écran 16:9 intégré au site.
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { PageMeta } from '../components/PageMeta';
import { useIsMobile } from '../hooks/useIsMobile';

const isIOS = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
};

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

// Point de départ fixe du programme TV (synchronisé pour tous les visiteurs)
const PROGRAM_EPOCH = Date.UTC(2026, 0, 1, 0, 0, 0);

// Construit le programme mixte : clips + pubs insérées à intervalle régulier
const buildProgram = (clips: any[], ads: any[], intervalSeconds: number): any[] => {
  const mixed: any[] = [];
  let nextAdTime = intervalSeconds;
  let adIdx = 0;
  let acc = 0;
  for (const clip of clips) {
    const dur = Number(clip.duration) || 240;
    if (ads.length > 0 && acc >= nextAdTime) {
      mixed.push({ ...ads[adIdx % ads.length], is_ad: true });
      adIdx++;
      nextAdTime += intervalSeconds;
    }
    mixed.push({ ...clip, is_ad: false });
    acc += dur;
  }
  return mixed;
};

// Position courante (index + offset en secondes) dans le programme, calculée à partir de l'heure
const computePosition = (program: any[]): { index: number; offset: number } => {
  if (!program.length) return { index: 0, offset: 0 };
  const total = program.reduce((s, c) => s + (Number(c.duration) || (c.is_ad ? 15 : 240)), 0);
  const elapsed = Math.floor((Date.now() - PROGRAM_EPOCH) / 1000);
  const pos = ((elapsed % total) + total) % total;
  let acc = 0;
  for (let i = 0; i < program.length; i++) {
    const d = Number(program[i].duration) || (program[i].is_ad ? 15 : 240);
    if (pos < acc + d) return { index: i, offset: Math.floor(pos - acc) };
    acc += d;
  }
  return { index: 0, offset: 0 };
};

// --- ICÔNES SVG ---
const Icons = {
  play: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 3 20 12 6 21 6 3" /></svg>,
  pause: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>,
  mute: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" /><line x1="23" y1="9" x2="17" y2="15" /><line x1="17" y1="9" x2="23" y2="15" /></svg>,
  unmute: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /><path d="M19.07 4.93a10 10 0 0 1 0 14.14" /></svg>,
  prev: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 5 16 5 20 12 16 19 6 19 10 12 6 5" /></svg>,
  next: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="18 5 8 5 4 12 8 19 18 19 14 12 18 5" /></svg>,
  fullscreen: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></svg>,
  exitFullscreen: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" /><path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" /></svg>,
};

export const TvPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { t } = useTranslation();
  const isMobile = useIsMobile(768);
  const headerOffset = isAdmin ? 144 : 116;

  const [clips, setClips] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  const [adInterval, setAdInterval] = useState(30);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(true);
  const [startOffset, setStartOffset] = useState(0);
  const [showManager, setShowManager] = useState(false);
  const [managerTab, setManagerTab] = useState<'program' | 'ads'>('program');
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [adding, setAdding] = useState(false);
  const [intervalInput, setIntervalInput] = useState('30');
  const [listPage, setListPage] = useState(1);
  const videoRef = useRef<HTMLVideoElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const ytRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<any>(null);
  const [ytReady, setYtReady] = useState(false);
  const [showLive, setShowLive] = useState(false);
  const controlsRef = useRef<HTMLDivElement>(null);
  const tviplyEmbedUrl = 'https://tviply.com/elektraq/embed';

  const colors = {
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#9e9e9e' : '#666666',
    border: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)',
    panelBg: isDark ? '#121216' : '#ffffff',
  };
  const accent = '#94c748';

  const fetchData = async () => {
    try {
      const { data: clipsData } = await supabase.from('tv_videos').select('*').eq('is_ad', false).eq('in_tv', true).order('position', { ascending: true });
      const { data: adsData } = await supabase.from('tv_videos').select('*').eq('is_ad', true).eq('in_tv', true).order('position', { ascending: true });
      const { data: settingsData } = await supabase.from('tv_settings').select('*').single();

      const clipsList = clipsData || [];
      const adsList = adsData || [];
      const interval = settingsData?.ad_interval_minutes || 30;

      setClips(clipsList);
      setAds(adsList);
      setAdInterval(interval);
      setIntervalInput(String(interval));

      // Programme mixte : clips + pubs insérées à intervalle régulier, position calculée immédiatement
      const prog = buildProgram(clipsList, adsList, interval * 60);
      if (prog.length) {
        const { index, offset } = computePosition(prog);
        setCurrentIndex(index);
        setStartOffset(offset);
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchData().finally(() => setLoading(false));
  }, []);

  useEffect(() => { setListPage(1); }, [managerTab]);

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange as any);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange as any);
    };
  }, []);

  // Contrôles éphémères : disparaissent après 3,5 s, réapparaissent au mouvement
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = () => {
      setControlsVisible(true);
      clearTimeout(timer);
      timer = setTimeout(() => setControlsVisible(false), 3500);
    };
    timer = setTimeout(() => setControlsVisible(false), 3500);
    const events = ['mousemove', 'mousedown', 'touchstart', 'keydown'] as const;
    events.forEach((ev) => window.addEventListener(ev, show));
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, show));
    };
  }, []);

  // Navigation D-pad / clavier (Android TV) : flèches gauche/droite entre les contrôles
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const container = controlsRef.current;
      if (!container) return;
      const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
      if (!buttons.length) return;
      const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
      let next: number;
      if (idx < 0) {
        next = e.key === 'ArrowRight' ? 0 : buttons.length - 1;
      } else {
        next = e.key === 'ArrowRight' ? (idx + 1) % buttons.length : (idx - 1 + buttons.length) % buttons.length;
      }
      e.preventDefault();
      buttons[next].focus();
      setControlsVisible(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const program = useMemo(() => buildProgram(clips, ads, adInterval * 60), [clips, ads, adInterval]);
  const currentClip = program[currentIndex];
  const nextClip = program[(currentIndex + 1) % program.length];
  const currentInfo = currentClip ? getVideoUrlInfo(currentClip.video_url) : null;

  const nextTrack = () => {
    if (!program.length) return;
    setCurrentIndex((p) => (p + 1) % program.length);
    setStartOffset(0);
  };
  const nextTrackRef = useRef(nextTrack);
  nextTrackRef.current = nextTrack;

  // Avance automatique au slot suivant (à la fin de la durée du clip courant)
  useEffect(() => {
    if (!program.length) return;
    const c = program[currentIndex];
    const d = Number(c?.duration) || (c?.is_ad ? 15 : 240);
    const remaining = Math.max(0, d - startOffset);
    const t = setTimeout(() => {
      setCurrentIndex((p) => (p + 1) % program.length);
      setStartOffset(0);
    }, remaining * 1000);
    return () => clearTimeout(t);
  }, [program, currentIndex, startOffset]);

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
      try { ytPlayerRef.current.loadVideoById({ videoId, startSeconds: 0 }); } catch {}
      return;
    }

    const player = new (window as any).YT.Player(ytRef.current, {
      videoId,
      playerVars: {
        autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3,
        mute: 1, controls: (isMobile || isIOS()) ? 1 : 0, start: startOffset || 0,
      },
      events: {
        onReady: (e: any) => { try { e.target.mute(); e.target.playVideo(); } catch {} },
        onStateChange: (e: any) => {
          if (e.data === 0) nextTrackRef.current();
        },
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
    const next = !muted;
    setMuted(next);
    const v = videoRef.current;
    if (v) v.muted = next;
    if (ytPlayerRef.current) {
      try { next ? ytPlayerRef.current.mute() : ytPlayerRef.current.unMute(); } catch {}
    }
  };

  const toggleFullscreen = () => {
    const el = screenRef.current;
    if (!el) return;
    // Sortie du pseudo plein écran (fallback iOS/iframe)
    if (pseudoFullscreen) { setPseudoFullscreen(false); return; }
    // iOS : pas de requestFullscreen sur les divs/iframes → plein écran natif de la <video>
    if (isIOS() && currentInfo?.type === 'video') {
      const v: any = videoRef.current;
      if (v?.webkitEnterFullscreen) { v.webkitEnterFullscreen(); return; }
    }
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => setPseudoFullscreen(true));
    } else if ((el as any).webkitRequestFullscreen) {
      (el as any).webkitRequestFullscreen();
    } else {
      // Fallback iOS/iframe : pseudo plein écran (position fixe plein écran)
      setPseudoFullscreen(true);
    }
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    setAdding(true);
    const isAd = managerTab === 'ads';
    const duration = newDuration.trim() ? parseInt(newDuration, 10) : (isAd ? 15 : 240);
    const position = isAd ? ads.length : clips.length;
    const { error } = await supabase.from('tv_videos').insert({
      title: newTitle.trim() || (isAd ? 'Pub' : t('tvPage.clip')),
      video_url: newUrl.trim(),
      duration,
      is_ad: isAd,
      position,
    });
    if (!error) {
      setNewTitle(''); setNewUrl(''); setNewDuration('');
      await fetchData();
    } else {
      alert(t('tvPage.errorPrefix') + error.message);
    }
    setAdding(false);
  };

  const removeItem = async (id: string) => {
    await supabase.from('tv_videos').delete().eq('id', id);
    await fetchData();
  };

  const moveItem = async (index: number, dir: -1 | 1) => {
    const list = managerTab === 'program' ? clips : ads;
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    const newList = [...list];
    [newList[index], newList[target]] = [newList[target], newList[index]];
    if (managerTab === 'program') setClips(newList); else setAds(newList);
    await Promise.all(newList.map((item, i) => supabase.from('tv_videos').update({ position: i }).eq('id', item.id)));
    await fetchData();
  };

  const saveInterval = async () => {
    const val = parseInt(intervalInput, 10);
    if (!val || val < 1) return;
    await supabase.from('tv_settings').update({ ad_interval_minutes: val }).eq('id', true);
    setAdInterval(val);
    await fetchData();
  };

  const ctrlBtn: React.CSSProperties = {
    background: 'rgba(0,0,0,0.45)', color: '#fff', border: '1px solid rgba(255,255,255,0.22)',
    borderRadius: 40, padding: 0, width: 40, height: 40, fontSize: 13, fontWeight: 800, cursor: 'pointer',
    backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'background 0.2s, transform 0.15s',
  };

  const inputStyle = {
    width: '100%', padding: '11px', background: isDark ? 'rgba(255,255,255,0.06)' : '#f3f4f6',
    border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain, fontSize: 14, outline: 'none', boxSizing: 'border-box' as const,
  };

  // Recadrage 16:9 en "cover" (remplit toujours l'écran, coupe le surplus) — 100% CSS
  const cropStyle: React.CSSProperties = {
    position: 'absolute',
    top: '50%', left: '50%',
    transform: `translate(-50%, -50%) scale(${isMobile ? 1 : 1.25})`,
    aspectRatio: '16 / 9',
    minWidth: '100%',
    minHeight: '100%',
    border: 'none',
  };

  const screenStyle: React.CSSProperties = {
    position: 'relative', width: '100%',
    height: isMobile ? undefined : `calc(100vh - ${headerOffset}px - 118px)`,
    minHeight: isMobile ? undefined : 420,
    aspectRatio: isMobile ? '16 / 9' : undefined,
    borderRadius: isMobile ? 16 : 20,
    overflow: 'hidden', background: '#000',
    border: `1px solid ${colors.border}`,
    boxShadow: isDark ? '0 30px 70px rgba(0,0,0,0.55)' : '0 30px 60px rgba(0,0,0,0.14)',
  };
  if (isFullscreen || pseudoFullscreen) {
    screenStyle.position = 'fixed';
    screenStyle.top = 0;
    screenStyle.right = 0;
    screenStyle.bottom = 0;
    screenStyle.left = 0;
    screenStyle.width = 'auto';
    screenStyle.height = 'auto';
    screenStyle.minHeight = undefined;
    screenStyle.aspectRatio = undefined;
    screenStyle.borderRadius = 0;
    screenStyle.border = 'none';
    screenStyle.boxShadow = 'none';
    if (pseudoFullscreen && !isFullscreen) {
      screenStyle.zIndex = 99999;
    }
  }

  return (
    <div style={{ width: '100%', minHeight: `calc(100vh - ${headerOffset}px)`, color: colors.textMain, fontFamily: 'Inter, sans-serif' }}>
      <PageMeta title="ELEKTRAQ TV" description="La chaîne vidéo ELEKTRAQ en continu : les clips en boucle." image="og-tv.jpg" imageWidth={1920} imageHeight={1080} />

      <div style={{ maxWidth: 1480, margin: '0 auto', padding: isMobile ? '12px 12px 24px' : '20px 24px 32px' }}>

        {/* BARRE D'EN-TÊTE */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: `linear-gradient(135deg, ${accent}, #6da233)`, color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 18, flexShrink: 0 }}>▶</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: isMobile ? 15 : 17, fontWeight: 900, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>ELEKTRAQ <span style={{ color: accent }}>TV</span></div>
              <div style={{ fontSize: 11, color: colors.textMuted, fontWeight: 600 }}>{t('tvPage.programme')} · {clips.length} {t('tvPage.clip').toLowerCase()}{clips.length > 1 ? 's' : ''}</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button onClick={() => setShowLive(s => !s)} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 15px', background: showLive ? 'rgba(255,45,85,0.18)' : `${accent}1f`, color: showLive ? '#ff5c7a' : accent, border: `1px solid ${showLive ? 'rgba(255,45,85,0.5)' : `${accent}55`}`, borderRadius: 40, fontSize: 13, fontWeight: 800, cursor: 'pointer' }}>
              {showLive ? '📺' : '🎙'} {showLive ? t('tvPage.clips') : t('tvPage.liveDJ')}
            </button>
            {isAdmin && (
              <button onClick={() => setShowManager(!showManager)} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 15px', background: `${accent}1f`, color: accent, border: `1px solid ${accent}55`, borderRadius: 40, fontSize: 13, fontWeight: 800, cursor: 'pointer' }}>
                ⚙ {t('tvPage.manage')}
              </button>
            )}
          </div>
        </div>

        {/* ÉCRAN TV */}
        <div
          ref={screenRef}
          style={screenStyle}
        >
          {showLive ? (
            <iframe
              key="live"
              src={tviplyEmbedUrl}
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              title="ELEKTRAQ - Live DJ"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }}
            />
          ) : currentInfo?.type === 'video' && currentClip ? (
            <video
              key={currentClip.id}
              ref={videoRef}
              src={currentInfo.src}
              autoPlay
              muted={muted}
              playsInline
              onLoadedMetadata={(e) => { const v = e.currentTarget; if (startOffset > 0) v.currentTime = startOffset; }}
              onEnded={nextTrack}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : currentInfo?.type === 'youtube' && currentClip ? (
            <div ref={ytRef} className="yt-host" style={cropStyle} />
          ) : currentInfo?.type === 'iframe' && currentClip ? (
            <iframe
              key={currentClip.id}
              src={currentInfo.src}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              style={cropStyle}
              allowFullScreen
            />
          ) : null}

          {/* Voile dégradé */}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.08) 26%, rgba(0,0,0,0.08) 55%, rgba(0,0,0,0.78) 100%)', pointerEvents: 'none' }} />

          {/* Bandeau EN DIRECT */}
          <div style={{ position: 'absolute', top: 16, left: 16, display: 'flex', alignItems: 'center', gap: 9, zIndex: 10, opacity: controlsVisible ? 1 : 0, transition: 'opacity 0.4s ease' }}>
            <span style={{ width: 9, height: 9, borderRadius: '50%', background: '#ff2d55', boxShadow: '0 0 10px #ff2d55', animation: 'tvPulse 1.5s infinite' }} />
            <span style={{ fontSize: 12, fontWeight: 900, letterSpacing: '2px', color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.5)' }}>{t('tvPage.live')}</span>
          </div>

          {/* BARRE D'INFO + CONTRÔLES */}
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '16px 18px 14px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14, zIndex: 10, opacity: controlsVisible ? 1 : 0, pointerEvents: controlsVisible ? 'auto' : 'none', transition: 'opacity 0.4s ease' }}>
            {/* Infos titre */}
            <div style={{ minWidth: 0, flex: 1 }}>
              {showLive ? (
                <>
                  <div style={{ fontSize: 10, fontWeight: 900, letterSpacing: '1.5px', color: '#ff2d55', textTransform: 'uppercase', marginBottom: 4 }}>{t('tvPage.live')}</div>
                  <div style={{ fontSize: isMobile ? 15 : 17, fontWeight: 800, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t('tvPage.liveDJ')}</div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: 10, fontWeight: 900, letterSpacing: '1.5px', color: accent, textTransform: 'uppercase', marginBottom: 4 }}>{t('tvPage.nowPlaying')}</div>
                  <div style={{ fontSize: isMobile ? 15 : 17, fontWeight: 800, color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,0.6)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{currentClip?.title}</div>
                  {nextClip && <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t('tvPage.upNext')} : {nextClip.title}</div>}
                </>
              )}
            </div>

            {/* Contrôles */}
            <div ref={controlsRef} style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
              {showLive ? (
                <button onClick={toggleFullscreen} style={ctrlBtn} title={(isFullscreen || pseudoFullscreen) ? t('tvPage.exitFullscreen') : t('tvPage.fullscreen')}>
                  {(isFullscreen || pseudoFullscreen) ? Icons.exitFullscreen : Icons.fullscreen}
                </button>
              ) : (
                <>
                  <button onClick={toggleMute} style={{ ...ctrlBtn, background: muted ? 'rgba(148,199,72,0.35)' : 'rgba(0,0,0,0.45)' }} title={muted ? t('tvPage.unmute') : t('tvPage.mute')}>
                    {muted ? Icons.mute : Icons.unmute}
                  </button>
                  <button onClick={toggleFullscreen} style={ctrlBtn} title={(isFullscreen || pseudoFullscreen) ? t('tvPage.exitFullscreen') : t('tvPage.fullscreen')}>
                    {(isFullscreen || pseudoFullscreen) ? Icons.exitFullscreen : Icons.fullscreen}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* États */}
          {loading && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 20, background: '#000' }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#fff', opacity: 0.7 }}>{t('tvPage.loading')}</span>
            </div>
          )}
          {!loading && program.length === 0 && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 20 }}>
              <div style={{ textAlign: 'center', maxWidth: 380, padding: 24, color: '#fff' }}>
                <div style={{ fontSize: 38, marginBottom: 10 }}>📺</div>
                <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 6 }}>{t('tvPage.noVideos')}</div>
                <div style={{ fontSize: 13, opacity: 0.7 }}>{t('tvPage.noVideosHint')}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Panneau de gestion (admin) — overlay au-dessus de l'écran */}
      {isAdmin && showManager && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, backdropFilter: 'blur(4px)' }}>
          <div style={{ width: '100%', maxWidth: 680, maxHeight: '88%', overflowY: 'auto', background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 14, padding: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 900 }}>{t('tvPage.manageTitle')}</h2>
              <button onClick={() => setShowManager(false)} style={{ background: 'transparent', border: 'none', color: colors.textMuted, fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>

            {/* Onglets */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <button onClick={() => setManagerTab('program')} style={{ flex: 1, padding: '10px', background: managerTab === 'program' ? accent : 'transparent', color: managerTab === 'program' ? '#000' : colors.textMain, border: `1px solid ${managerTab === 'program' ? accent : colors.border}`, borderRadius: 8, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                📺 {t('tvPage.programTab')}
              </button>
              <button onClick={() => setManagerTab('ads')} style={{ flex: 1, padding: '10px', background: managerTab === 'ads' ? accent : 'transparent', color: managerTab === 'ads' ? '#000' : colors.textMain, border: `1px solid ${managerTab === 'ads' ? accent : colors.border}`, borderRadius: 8, fontWeight: 800, fontSize: 13, cursor: 'pointer' }}>
                📢 {t('tvPage.adsTab')}
              </button>
            </div>

            {/* Réglage intervalle de pub (onglet Programme) */}
            {managerTab === 'program' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', borderRadius: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: colors.textMain, whiteSpace: 'nowrap' }}>{t('tvPage.adInterval')}</span>
                <input value={intervalInput} onChange={(e) => setIntervalInput(e.target.value)} type="number" min="1" style={{ width: 70, ...inputStyle }} />
                <span style={{ fontSize: 13, color: colors.textMuted }}>{t('tvPage.minutes')}</span>
                <button onClick={saveInterval} style={{ marginLeft: 'auto', padding: '8px 14px', background: accent, color: '#000', border: 'none', borderRadius: 8, fontWeight: 800, fontSize: 12, cursor: 'pointer' }}>{t('tvPage.save')}</button>
              </div>
            )}

            {/* Formulaire d'ajout */}
            <form onSubmit={addItem} style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
              <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder={managerTab === 'program' ? t('tvPage.clipTitlePlaceholder') : t('tvPage.adTitlePlaceholder')} style={inputStyle} />
              <input value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder={t('tvPage.urlPlaceholder')} style={inputStyle} required />
              <input value={newDuration} onChange={(e) => setNewDuration(e.target.value)} placeholder={t('tvPage.duration')} type="number" min="1" style={inputStyle} />
              <button type="submit" disabled={adding} style={{ padding: '11px', background: '#94c748', color: '#000', border: 'none', borderRadius: 8, fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>
                {adding ? t('tvPage.adding') : (managerTab === 'program' ? t('tvPage.add') : t('tvPage.addAd'))}
              </button>
            </form>

            {/* Liste (paginée) */}
            {(() => {
              const list = managerTab === 'program' ? clips : ads;
              const totalPages = Math.max(1, Math.ceil(list.length / 10));
              const safePage = Math.min(listPage, totalPages);
              const current = list.slice((safePage - 1) * 10, safePage * 10);
              return (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {current.map((item, i) => {
                      const idx = (safePage - 1) * 10 + i;
                      return (
                        <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', borderRadius: 8 }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <button onClick={() => moveItem(idx, -1)} disabled={idx === 0} style={{ background: 'transparent', border: 'none', color: idx === 0 ? 'transparent' : colors.textMuted, cursor: idx === 0 ? 'default' : 'pointer', fontSize: 12, lineHeight: 1, padding: '2px 4px' }}>▲</button>
                            <button onClick={() => moveItem(idx, 1)} disabled={idx === list.length - 1} style={{ background: 'transparent', border: 'none', color: idx === list.length - 1 ? 'transparent' : colors.textMuted, cursor: idx === list.length - 1 ? 'default' : 'pointer', fontSize: 12, lineHeight: 1, padding: '2px 4px' }}>▼</button>
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {item.is_ad && <span style={{ color: '#ff9f43', fontWeight: 800, marginRight: 6 }}>📢</span>}
                              {item.title}
                            </div>
                            <div style={{ fontSize: 11, color: colors.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.video_url}</div>
                          </div>
                          <button onClick={() => removeItem(item.id)} style={{ background: 'rgba(255,45,85,0.15)', border: 'none', color: '#ff5c7a', borderRadius: 6, padding: '6px 10px', cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>{t('tvPage.delete')}</button>
                        </div>
                      );
                    })}
                    {list.length === 0 && <div style={{ textAlign: 'center', color: colors.textMuted, padding: 16 }}>{t('tvPage.noVideosList')}</div>}
                  </div>
                  {totalPages > 1 && (
                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, padding: '12px 0 0', marginTop: 12, borderTop: `1px solid ${colors.border}` }}>
                      <button onClick={() => setListPage(p => Math.max(1, p - 1))} disabled={safePage === 1} style={{ background: 'transparent', border: `1px solid ${colors.border}`, color: safePage === 1 ? 'transparent' : colors.textMain, borderRadius: 6, padding: '5px 12px', cursor: safePage === 1 ? 'default' : 'pointer', fontWeight: 800 }}>←</button>
                      <span style={{ fontSize: 12, color: colors.textMuted, fontWeight: 700 }}>{safePage} / {totalPages}</span>
                      <button onClick={() => setListPage(p => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} style={{ background: 'transparent', border: `1px solid ${colors.border}`, color: safePage === totalPages ? 'transparent' : colors.textMain, borderRadius: 6, padding: '5px 12px', cursor: safePage === totalPages ? 'default' : 'pointer', fontWeight: 800 }}>→</button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      <style>{`@keyframes tvPulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } } .yt-host iframe { width: 100% !important; height: 100% !important; } button:focus-visible { outline: 2px solid #94c748; outline-offset: 2px; }`}</style>
    </div>
  );
};
