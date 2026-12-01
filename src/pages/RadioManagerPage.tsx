// src/pages/RadioManagerPage.tsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { parseBlob } from 'music-metadata-browser';
import { supabase, AUDIO_BUCKET } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useTranslation } from 'react-i18next';
import { RADIO_FONTS } from '../lib/radioFonts';

const genPassword = () => {
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
};

export const RadioManagerPage: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { t: translate } = useTranslation();
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();
  const radioTab = (searchParams.get('tab') || 'musics') as 'musics' | 'jingles' | 'schedules' | 'rules' | 'appearance' | 'private';
  const setRadioTab = (tab: 'musics' | 'jingles' | 'schedules' | 'rules' | 'appearance' | 'private') => {
    setSearchParams({ tab });
  };

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [myTracks, setMyTracks] = useState<any[]>([]);
  const [myPlaylists, setMyPlaylists] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);

  const [showJingleModal, setShowJingleModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showLiveGuide, setShowLiveGuide] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  
  const [jingleForm, setJingleForm] = useState({ title: '', audioFile: null as File | null });
  const [scheduleForm, setScheduleForm] = useState({ title: '', start_time: '08:00', end_time: '10:00', playlist_id: '', days: [] as string[] });
  const [previewTrack, setPreviewTrack] = useState<any>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const [uploadPlaylistId, setUploadPlaylistId] = useState('');
  const [radioPlaylistId, setRadioPlaylistId] = useState('');
  const [importPrivate, setImportPrivate] = useState(false);
  const [selectedTracks, setSelectedTracks] = useState<string[]>([]);

  const [filterGenre, setFilterGenre] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'in_radio' | 'off_radio'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'title' | 'artist' | 'bpm'>('date');

  const [radioSearch, setRadioSearch] = useState('');
  const [radioPage, setRadioPage] = useState(1);
  const itemsPerPageRadio = 10;

  const [isLive, setIsLive] = useState(false);
  const [liveUrl, setLiveUrl] = useState('');
  const [profileUsername, setProfileUsername] = useState('');
  const [streamHost, setStreamHost] = useState('');
  const [streamPort, setStreamPort] = useState<number | null>(null);
  const [streamPassword, setStreamPassword] = useState('');
  const [streamMount, setStreamMount] = useState('');
  
  // Réglages Page Web
  const [radioBgUrl, setRadioBgUrl] = useState('');
  const [radioBgType, setRadioBgType] = useState('animated');
  const [radioBgOpacity, setRadioBgOpacity] = useState(0.6);
  const [radioBgAnimation, setRadioBgAnimation] = useState('aurora');
  const [uploadingBg, setUploadingBg] = useState(false);

  const [radioLogoUrl, setRadioLogoUrl] = useState('');
  const [radioInstructions, setRadioInstructions] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [radioVisualizerColor, setRadioVisualizerColor] = useState('#b0b0b0');
  const [radioTitleColorStart, setRadioTitleColorStart] = useState('#b0b0b0');
  const [radioTitleColor, setRadioTitleColor] = useState('#ffffff');
  const [radioTitleSplitStart, setRadioTitleSplitStart] = useState(0);
  const [radioTitleSplitEnd, setRadioTitleSplitEnd] = useState(100);
  const [radioTitleText, setRadioTitleText] = useState('Le son de');
  const [radioSlogan, setRadioSlogan] = useState('Play the Beat. Feel the Sound. Live the Experience.');
  const [radioName, setRadioName] = useState('ELEKTRAQ Radio');
  const [radioFont, setRadioFont] = useState('');

  // Réglages Player Popup
  const [playerBgType, setPlayerBgType] = useState('color');
  const [playerBgValue, setPlayerBgValue] = useState('#05050a');
  const [playerBgAnimation, setPlayerBgAnimation] = useState('aurora');
  const [uploadingPlayerBg, setUploadingPlayerBg] = useState(false);

  // ✅ RÉGLAGES : Règles & Crossfade
  const [noRepeatEnabled, setNoRepeatEnabled] = useState(false);
  const [noRepeatMinutes, setNoRepeatMinutes] = useState(60);
  const [jingleInterval, setJingleInterval] = useState(30);
  
  const [crossfadeEnabled, setCrossfadeEnabled] = useState(false);
  const [crossfadeDuration, setCrossfadeDuration] = useState(3); // En secondes
  const [limiterEnabled, setLimiterEnabled] = useState(true);

  const colors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    sidebarBg: isDark ? '#121212' : '#ffffff',
    panelBg: isDark ? '#18181b' : '#ffffff',
    inputBg: isDark ? '#09090b' : '#f1f5f9',
    border: isDark ? '#27272a' : '#e2e8f0',
    textMain: isDark ? '#f8fafc' : '#0f172a',
    textMuted: isDark ? '#a1a1aa' : '#64748b',
    accent: isDark ? '#ffffff' : '#111111',
    danger: '#b0b0b0',
    success: '#b0b0b0',
  };

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const { data: profileData } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (profileData) {
        setIsLive(profileData.is_live || false);
        setProfileUsername(profileData.username || '');

        // Identifiants de diffusion (multi-radios) — générés à la 1ère visite si absents
        let sh = profileData.radio_stream_host || '';
        let sp: number | null = profileData.radio_stream_port || null;
        let spw = profileData.radio_stream_password || '';
        let sm = profileData.radio_stream_mount || '';
        if (!sm && profileData.username) {
          sm = profileData.username.toLowerCase().replace(/[^a-z0-9-]/g, '-');
          spw = genPassword();
          const { data: portsData } = await supabase.from('profiles').select('radio_stream_port').not('radio_stream_port', 'is', null);
          const maxPort = (portsData || []).reduce((m: number, p: any) => Math.max(m, Number(p.radio_stream_port) || 0), 8004);
          sp = maxPort + 1;
          sh = '134.209.206.13';
          const flux = `https://${sh}.sslip.io/${sm}`;
          await supabase.from('profiles').update({ radio_stream_host: sh, radio_stream_port: sp, radio_stream_password: spw, radio_stream_mount: sm, live_url: flux }).eq('id', user.id);
        }
        setStreamHost(sh);
        setStreamPort(sp);
        setStreamPassword(spw);
        setStreamMount(sm);
        setLiveUrl(profileData.live_url || (sm ? `https://${sh}.sslip.io/${sm}` : ''));
        setRadioBgUrl(profileData.radio_bg_url || '');
        setRadioBgType(profileData.radio_bg_type || 'animated');
        setRadioBgOpacity(profileData.radio_bg_opacity ?? 0.6);
        setRadioBgAnimation(profileData.radio_bg_animation || 'aurora');
        setRadioLogoUrl(profileData.radio_custom_logo_url || '');
        setRadioInstructions(profileData.radio_instructions || '');
        setRadioVisualizerColor(profileData.radio_visualizer_color || '#b0b0b0');
        setRadioTitleColorStart(profileData.radio_title_color_start || '#b0b0b0');
        setRadioTitleColor(profileData.radio_title_color || '#ffffff');
        setRadioTitleSplitStart(profileData.radio_title_split_start ?? 0);
        setRadioTitleSplitEnd(profileData.radio_title_split_end ?? 100);
        setRadioTitleText(profileData.radio_title_text || 'Le son de');
        setRadioSlogan(profileData.radio_slogan || 'Play the Beat. Feel the Sound. Live the Experience.');
        setRadioName(profileData.radio_name || 'ELEKTRAQ Radio');
        setRadioFont(profileData.radio_font || '');
        
        setPlayerBgType(profileData.player_bg_type || 'color');
        setPlayerBgValue(profileData.player_bg_value || '#05050a');
        setPlayerBgAnimation(profileData.player_bg_animation || 'aurora');

        setNoRepeatEnabled(profileData.radio_no_repeat_enabled || false);
        setNoRepeatMinutes(profileData.radio_no_repeat_minutes ?? 60);
        setJingleInterval(profileData.jingle_interval_minutes ?? 30);
        
        setCrossfadeEnabled(profileData.radio_crossfade_enabled || false);
        setCrossfadeDuration(profileData.radio_crossfade_duration ?? 3);
        setLimiterEnabled(profileData.radio_limiter_enabled !== false);
      }

      const { data: tracksData } = await supabase.from('tracks').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      if (tracksData) setMyTracks(tracksData);

      const { data: playlistsData } = await supabase.from('playlists').select('*').eq('user_id', user.id);
      if (playlistsData) setMyPlaylists(playlistsData);

      const { data: schedulesData } = await supabase.from('radio_schedules').select('*, playlists(name)').eq('user_id', user.id).order('start_time');
      if (schedulesData) setSchedules(schedulesData);

      setLoading(false);
    };
    fetchData();
  }, [user]);

  const toggleLiveStatus = async () => {
    if (!user) return;
    if (!isLive && !liveUrl.trim()) return alert(translate('radioManager.enterStreamUrl'));
    setSaving(true);
    const { error } = await supabase.from('profiles').update({ is_live: !isLive, live_url: liveUrl }).eq('id', user.id);
    setSaving(false);
    if (!error) { setIsLive(!isLive); alert(isLive ? translate('radioManager.liveEnded') : translate('radioManager.liveStarted')); }
  };

  const toggleRadioStatus = async (trackId: string, currentStatus: boolean) => {
    const track = myTracks.find(t => t.id === trackId);
    // ✅ Les promos sans fichier audio ne peuvent pas être diffusées à la radio
    if (!currentStatus && track && !track.audio_url) {
      alert(translate('radioManager.noAudioFile'));
      return;
    }
    const { error } = await supabase.from('tracks').update({ in_radio: !currentStatus }).eq('id', trackId);
    if (!error) setMyTracks(myTracks.map(t => t.id === trackId ? { ...t, in_radio: !currentStatus } : t));
  };

  const applyPlaylistToRadio = async (status: boolean) => {
    if (!radioPlaylistId) return alert(translate('radioManager.selectPlaylist'));
    setSaving(true);
    const { data: pt } = await supabase.from('playlist_tracks').select('track_id').eq('playlist_id', radioPlaylistId);
    const ids = (pt || []).map((r: any) => r.track_id);
    if (ids.length === 0) { setSaving(false); return alert(translate('radioManager.emptyPlaylist')); }
    const { error } = await supabase.from('tracks').update({ in_radio: status }).in('id', ids);
    if (!error) {
      setMyTracks(prev => prev.map(t => ids.includes(t.id) ? { ...t, in_radio: status } : t));
      alert(status ? translate('radioManager.playlistOnAir') : translate('radioManager.playlistOffAir'));
    }
    setSaving(false);
  };

  const handleDeleteTrack = async (trackId: string) => {
    if (!window.confirm(translate('radioManager.confirmDeleteTrack'))) return;
    await supabase.from('tracks').delete().eq('id', trackId);
    setMyTracks(myTracks.filter(t => t.id !== trackId));
  };

  const handleBulkUpload = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0 || !user) return;
    setUploading(true);
    setUploadProgress(0);
    const filesArray = Array.from(files);
    const total = filesArray.length;
    let successCount = 0;

    const isJingleMode = radioTab === 'jingles';

    for (let i = 0; i < filesArray.length; i++) {
      const file = filesArray[i];
      if (!file.type.includes('audio')) continue;

      try {
        let title = file.name.replace(/\.[^/.]+$/, '');
        let artist = profileUsername;
        let genre = isJingleMode ? 'Jingle' : 'Inconnu';
        let coverUrl: string | null = null;

        try {
          const metadata = await parseBlob(file, { skipCovers: false });
          const common = metadata.common;

          if (common.title && !isJingleMode) title = common.title;
          if (common.artist && !isJingleMode) artist = common.artist;
          if (common.genre && common.genre[0] && !isJingleMode) genre = common.genre[0];

          if (common.picture && common.picture.length > 0) {
            const pic = common.picture[0];
            const mimeType = pic.format || 'image/jpeg';
            const byteArray = new Uint8Array(pic.data);
            const blob = new Blob([byteArray], { type: mimeType });
            
            const imgExt = mimeType.split('/')[1] || 'jpg';
            const imgName = `${user.id}/covers/${Date.now()}-${i}.${imgExt}`;

            const { error: imgErr } = await supabase.storage.from(AUDIO_BUCKET).upload(imgName, blob);
            if (!imgErr) {
              const { data: imgData } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(imgName);
              coverUrl = imgData.publicUrl;
            }
          }
        } catch (err) {
           console.warn("Pas de métadonnées ou d'image trouvée.");
        }

        const ext = file.name.split('.').pop();
        const name = `${user.id}/radio-${Date.now()}-${i}.${ext}`;
        const { error: upErr } = await supabase.storage.from(AUDIO_BUCKET).upload(name, file);
        if (upErr) throw upErr;
        const { data: urlData } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(name);

        const { data: newTrack, error: dbErr } = await supabase.from('tracks').insert({
          user_id: user.id, 
          title, 
          artist, 
          genre, 
          audio_url: urlData.publicUrl, 
          cover_url: coverUrl,
          in_radio: (radioTab === 'private' || importPrivate) ? false : true, 
          is_jingle: isJingleMode,
          is_private: (radioTab === 'private' || importPrivate),
          peaks: [], 
          duration: 0, 
          likes_count: 0, 
          downloads: 0
        }).select().single();

        if (dbErr) throw dbErr;

        if (newTrack && uploadPlaylistId && !isJingleMode) {
          const { count } = await supabase.from('playlist_tracks').select('*', { count: 'exact', head: true }).eq('playlist_id', uploadPlaylistId);
          await supabase.from('playlist_tracks').insert({ playlist_id: uploadPlaylistId, track_id: newTrack.id, order: (count || 0) + 1 });
        }
        successCount++;
      } catch (err) {
        console.error(`Erreur sur ${file.name}:`, err);
      }
      setUploadProgress(Math.round(((i + 1) / total) * 100));
    }

    const { data: tracksData } = await supabase.from('tracks').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (tracksData) setMyTracks(tracksData);

    setUploading(false);
    setUploadProgress(0);
    e.target.value = '';
    if (successCount > 0) alert(translate('radioManager.uploadSuccess', { count: successCount, type: isJingleMode ? 'jingle(s)' : 'son(s)' }));
  };

  const toggleSelectAll = () => {
    if (selectedTracks.length === currentTracks.length && currentTracks.length > 0) {
      setSelectedTracks([]);
    } else {
      setSelectedTracks(currentTracks.map(t => t.id));
    }
  };

  const toggleSelectTrack = (id: string) => {
    setSelectedTracks(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const bulkToggleRadio = async (status: boolean) => {
    if (selectedTracks.length === 0) return;
    setSaving(true);
    const { error } = await supabase.from('tracks').update({ in_radio: status }).in('id', selectedTracks);
    if (!error) {
      setMyTracks(prev => prev.map(t => selectedTracks.includes(t.id) ? { ...t, in_radio: status } : t));
      setSelectedTracks([]);
    }
    setSaving(false);
  };

  const bulkDelete = async () => {
    if (selectedTracks.length === 0) return;
    if (!window.confirm(translate('radioManager.confirmBulkDelete', { count: selectedTracks.length }))) return;
    setSaving(true);
    const { error } = await supabase.from('tracks').delete().in('id', selectedTracks);
    if (!error) {
      setMyTracks(prev => prev.filter(t => !selectedTracks.includes(t.id)));
      setSelectedTracks([]);
    }
    setSaving(false);
  };

  const handleJingleUpload = async (e: React.FormEvent) => {
    e.preventDefault(); if (!user || !jingleForm.audioFile || !jingleForm.title) return;
    setUploading(true);
    try {
      const ext = jingleForm.audioFile.name.split('.').pop();
      const name = `${user.id}/jingle-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(AUDIO_BUCKET).upload(name, jingleForm.audioFile);
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(name);

      const { data, error } = await supabase.from('tracks').insert({
        user_id: user.id, title: jingleForm.title, artist: profileUsername || 'Jingle', genre: 'Jingle', audio_url: urlData.publicUrl, is_jingle: true, in_radio: true, peaks: [], duration: 0, likes_count: 0, downloads: 0
      }).select().single();

      if (error) throw error;
      if (data) {
        setMyTracks([data, ...myTracks]);
        setRadioTab('jingles');
      }
      setShowJingleModal(false); setJingleForm({ title: '', audioFile: null });
    } catch (err: any) { alert(translate('radioManager.errorPrefix') + err.message); } finally { setUploading(false); }
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault(); if (!user || !scheduleForm.playlist_id || !scheduleForm.title) return;
    if (scheduleForm.days.length === 0) return alert(translate('radioManager.selectDay'));
    setUploading(true);
    try {
      const { data, error } = await supabase.from('radio_schedules').insert({
        user_id: user.id, title: scheduleForm.title, start_time: scheduleForm.start_time, end_time: scheduleForm.end_time, playlist_id: scheduleForm.playlist_id, days: scheduleForm.days
      }).select('*, playlists(name)').single();
      
      if (error) throw error;
      if (data) setSchedules([...schedules, data].sort((a,b) => a.start_time.localeCompare(b.start_time)));
      setShowScheduleModal(false); setScheduleForm({ title: '', start_time: '08:00', end_time: '10:00', playlist_id: '', days: [] });
    } catch (err: any) { alert(translate('radioManager.errorPrefix') + err.message); } finally { setUploading(false); }
  };

  const handleDeleteSchedule = async (id: string) => {
    if (!window.confirm(translate('radioManager.confirmDeleteSchedule'))) return;
    await supabase.from('radio_schedules').delete().eq('id', id);
    setSchedules(schedules.filter(s => s.id !== id));
  };

  const handleBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingBg(true);
    try {
      const isVideo = file.type.includes('video');
      const ext = file.name.split('.').pop();
      const name = `${user.id}/radio-bg-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('media').upload(name, file);
      if (error) throw error;
      const { data } = supabase.storage.from('media').getPublicUrl(name);
      setRadioBgUrl(data.publicUrl); setRadioBgType(isVideo ? 'video' : 'image');
    } catch (err: any) { alert("Erreur d'upload : " + err.message); } finally { setUploadingBg(false); }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingLogo(true);
    try {
      const ext = file.name.split('.').pop();
      const name = `${user.id}/radio-logo-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('media').upload(name, file);
      if (error) throw error;
      const { data } = supabase.storage.from('media').getPublicUrl(name);
      setRadioLogoUrl(data.publicUrl);
    } catch (err: any) { alert("Erreur d'upload du logo : " + err.message); } finally { setUploadingLogo(false); }
  };

  const handlePlayerBgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingPlayerBg(true);
    try {
      const isVideo = file.type.includes('video');
      const ext = file.name.split('.').pop();
      const name = `${user.id}/player-bg-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from('media').upload(name, file);
      if (error) throw error;
      const { data } = supabase.storage.from('media').getPublicUrl(name);
      setPlayerBgValue(data.publicUrl); 
      setPlayerBgType(isVideo ? 'video' : 'image');
    } catch (err: any) { alert("Erreur d'upload : " + err.message); } finally { setUploadingPlayerBg(false); }
  };

  const handleSaveBackground = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      radio_bg_url: radioBgUrl,
      radio_bg_type: radioBgType,
      radio_bg_opacity: radioBgOpacity,
      radio_bg_animation: radioBgAnimation,
      radio_custom_logo_url: radioLogoUrl,
      radio_instructions: radioInstructions,
      radio_visualizer_color: radioVisualizerColor,
      radio_title_color_start: radioTitleColorStart,
      radio_title_color: radioTitleColor,
      radio_title_split_start: radioTitleSplitStart,
      radio_title_split_end: radioTitleSplitEnd,
      radio_title_text: radioTitleText,
      radio_slogan: radioSlogan,
      radio_name: radioName,
      radio_font: radioFont,
      player_bg_type: playerBgType,
      player_bg_value: playerBgValue,
      player_bg_animation: playerBgAnimation
    }).eq('id', user.id);
    setSaving(false);
    if (error) { alert(translate('radioManager.errorPrefix') + error.message); } 
    else { alert(translate('radioManager.appearanceSaved')); }
  };

  const handleSaveRules = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      radio_no_repeat_enabled: noRepeatEnabled,
      radio_no_repeat_minutes: noRepeatMinutes,
      jingle_interval_minutes: jingleInterval,
      radio_crossfade_enabled: crossfadeEnabled,
      radio_crossfade_duration: crossfadeDuration,
      radio_limiter_enabled: limiterEnabled
    }).eq('id', user.id);
    setSaving(false);
    if (error) { alert(translate('radioManager.errorPrefix') + error.message); }
    else { alert(translate('radioManager.rulesSaved')); }
  };

  const availableGenres = useMemo(() => {
    const genres = new Set<string>();
    myTracks.forEach(t => {
      if (t.genre && t.genre !== 'Jingle') genres.add(t.genre);
    });
    return Array.from(genres).sort();
  }, [myTracks]);

  const filteredRadioTracks = useMemo(() => {
    let list = myTracks.filter(t => {
      if (radioTab === 'jingles') return t.is_jingle;
      if (radioTab === 'private') return t.is_private === true;
      return !t.is_jingle && !t.is_private;
    });
    if (radioSearch.trim()) {
      const q = radioSearch.toLowerCase();
      list = list.filter(t => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q));
    }
    if (filterGenre !== 'all') list = list.filter(t => t.genre === filterGenre);
    if (filterStatus === 'in_radio') list = list.filter(t => t.in_radio);
    else if (filterStatus === 'off_radio') list = list.filter(t => !t.in_radio);
    
    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case 'title': return a.title.localeCompare(b.title);
        case 'artist': return a.artist.localeCompare(b.artist);
        case 'bpm': return (b.bpm || 0) - (a.bpm || 0);
        case 'date':
        default: return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
    });
    return list;
  }, [myTracks, radioTab, radioSearch, filterGenre, filterStatus, sortBy]);

  useEffect(() => { setRadioPage(1); setSelectedTracks([]); }, [radioTab, radioSearch, filterGenre, filterStatus, sortBy]);
  const indexOfLast = radioPage * itemsPerPageRadio;
  const currentTracks = filteredRadioTracks.slice(indexOfLast - itemsPerPageRadio, indexOfLast);
  const totalPages = Math.ceil(filteredRadioTracks.length / itemsPerPageRadio);

  if (loading) return <div style={{ padding: 40, color: colors.textMain, textAlign: 'center', background: colors.bg, minHeight: '100vh' }}>{translate('radioManager.loading')}</div>;

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: '40px 24px', color: colors.textMain, fontFamily: 'Inter, sans-serif', background: colors.bg, minHeight: '100vh', paddingBottom: selectedTracks.length > 0 ? 120 : 40 }}>
      
      <style>{`
        .dash-card { background: ${colors.panelBg}; border: 1px solid ${colors.border}; border-radius: 8px; }
        .dash-input { width: 100%; background: ${colors.inputBg}; border: 1px solid ${colors.border}; border-radius: 6px; padding: 10px 12px; color: ${colors.textMain}; font-size: 14px; outline: none; transition: border-color 0.2s; }
        .dash-input:focus { border-color: ${colors.accent}; }
        .dash-btn { padding: 8px 16px; border-radius: 6px; font-weight: 600; font-size: 13px; cursor: pointer; transition: all 0.2s; border: 1px solid transparent; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
        .dash-btn-primary { background: ${colors.textMain}; color: ${colors.bg}; }
        .dash-btn-primary:hover { opacity: 0.8; }
        .dash-btn-secondary { background: transparent; color: ${colors.textMain}; border: 1px solid ${colors.border}; }
        .dash-btn-secondary:hover { background: ${colors.inputBg}; }
        .dash-btn-danger { background: transparent; color: ${colors.danger}; border: 1px solid ${colors.danger}; }
        .dash-btn-danger:hover { background: rgba(176, 176, 176, 0.1); }
        .dash-tab { padding: 8px 16px; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; border: 1px solid transparent; transition: all 0.2s; color: ${colors.textMuted}; background: transparent; }
        .dash-tab:hover { color: ${colors.textMain}; }
        .dash-tab.active { background: ${colors.inputBg}; color: ${colors.textMain}; border-color: ${colors.border}; }
        .dash-table { width: 100%; border-collapse: collapse; text-align: left; }
        .dash-table th { padding: 12px 16px; font-size: 11px; font-weight: 600; text-transform: uppercase; color: ${colors.textMuted}; border-bottom: 1px solid ${colors.border}; letter-spacing: 0.5px; }
        .dash-table td { padding: 12px 16px; border-bottom: 1px solid ${colors.border}; font-size: 14px; }
        .dash-table tr:hover { background: rgba(255,255,255,0.02); }
        .dash-table tr.selected { background: rgba(255, 255, 255, 0.05); }
        .dropzone { border: 1px dashed ${colors.border}; border-radius: 8px; padding: 16px; text-align: center; cursor: pointer; transition: all 0.2s; background: ${colors.inputBg}; }
        .dropzone:hover { border-color: ${colors.textMuted}; }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <button onClick={() => navigate('/settings')} style={{ background: 'transparent', border: 'none', color: colors.textMuted, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 500, marginBottom: 10, padding: 0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg> {translate('radioManager.backToArtist')}
          </button>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)', border: isDark ? '1px solid rgba(255,255,255,0.15)' : '1px solid rgba(0,0,0,0.15)', padding: '4px 12px', borderRadius: 20, fontSize: 10, fontWeight: 800, color: colors.textMuted, letterSpacing: '1.5px', marginBottom: 10, textTransform: 'uppercase' }}>
            {translate('radioManager.studioRadio')}
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0, letterSpacing: '-1px', color: colors.textMain }}>📻 Radio Manager</h1>
          <p style={{ color: colors.textMuted, fontSize: 14, margin: '6px 0 0 0', fontWeight: 500 }}>{translate('radioManager.subtitle')}</p>
        </div>
        {profileUsername && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a href={`/radio/${profileUsername}`} target="_blank" rel="noopener noreferrer" className="dash-btn dash-btn-secondary" style={{ textDecoration: 'none' }} onClick={() => previewAudioRef.current?.pause()}>{translate('radioManager.listenRadio')}</a>
            
            <button 
              onClick={() => {
                if (!profileUsername) return;
                const m3uUrl = `https://dropzone-dj.vercel.app/radio/${encodeURIComponent(profileUsername)}/stream.m3u`;
                navigator.clipboard.writeText(m3uUrl);
                alert(translate('radioManager.m3uCopied', { url: m3uUrl }));
              }} 
              className="dash-btn dash-btn-secondary" 
              style={{ borderColor: colors.accent, color: colors.accent }}
            >
              {translate('radioManager.copyM3u')}
            </button>

            <button className="dash-btn dash-btn-primary" onClick={() => setShowJingleModal(true)}>{translate('radioManager.addJingle')}</button>
          </div>
        )}
      </div>

      <div className="dash-card" style={{ padding: 24, marginBottom: 24, borderLeft: isLive ? `3px solid ${colors.danger}` : `3px solid ${colors.accent}`, background: isLive ? 'rgba(176,176,176,0.06)' : colors.panelBg }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
          <div>
            <h2 style={{ margin: '0 0 6px 0', fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              {isLive ? translate('radioManager.liveOngoing') : translate('radioManager.directAudio')}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: colors.textMuted }}>
              {isLive
                ? translate('radioManager.liveOngoingDesc')
                : translate('radioManager.directAudioDesc')}
            </p>
          </div>
          <button onClick={() => setShowLiveGuide(!showLiveGuide)} className="dash-btn dash-btn-secondary" style={{ fontSize: 12 }}>
            {showLiveGuide ? translate('radioManager.hideGuide') : translate('radioManager.showGuide')}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6, color: colors.textMuted }}>{translate('radioManager.streamUrlLabel')}</label>
            <input type="text" placeholder="Ex: http://ton-serveur:8000/live" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} disabled={isLive} className="dash-input" />
          </div>
          <button onClick={toggleLiveStatus} disabled={saving} className={`dash-btn ${isLive ? 'dash-btn-danger' : 'dash-btn-primary'}`} style={{ alignSelf: 'flex-end' }}>
            {isLive ? translate('radioManager.stopLive') : translate('radioManager.goLive')}
          </button>
        </div>

        {showLiveGuide && (
          <div style={{ marginTop: 20, padding: 20, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 12, fontSize: 13, lineHeight: 1.7 }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: 13, fontWeight: 800 }}>🎙️ Passer en direct — mode d'emploi</h3>

            <div style={{ padding: 14, background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 8, marginBottom: 16 }}>
              <div style={{ fontWeight: 800, marginBottom: 8 }}>🔑 Tes identifiants de connexion</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
                <div><span style={{ color: colors.textMuted }}>Serveur :</span> <strong>{streamHost}</strong></div>
                <div><span style={{ color: colors.textMuted }}>Port :</span> <strong>{streamPort}</strong></div>
                <div><span style={{ color: colors.textMuted }}>Mot de passe :</span> <strong>{streamPassword}</strong></div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <span style={{ flexShrink: 0, width: 22, height: 22, borderRadius: '50%', background: colors.accent, color: isDark ? '#000' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>1</span>
                <div><strong>Mets ton lien d'écoute</strong> dans le champ ci-dessus : <code style={{ background: colors.border, padding: '2px 6px', borderRadius: 4 }}>{`https://${streamHost}.sslip.io/${streamMount}`}</code></div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <span style={{ flexShrink: 0, width: 22, height: 22, borderRadius: '50%', background: colors.accent, color: isDark ? '#000' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>2</span>
                <div><strong>Télécharge BUTT</strong> (gratuit, le plus simple) : <code style={{ background: colors.border, padding: '2px 6px', borderRadius: 4 }}>danielnoethen.de/butt</code></div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <span style={{ flexShrink: 0, width: 22, height: 22, borderRadius: '50%', background: colors.accent, color: isDark ? '#000' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>3</span>
                <div><strong>Configure BUTT :</strong> ⚙ Settings → ADD server → Type <strong>Icecast</strong>, Address <strong>{streamHost}</strong>, Port <strong>{streamPort}</strong>, Password <strong>{streamPassword}</strong>.</div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <span style={{ flexShrink: 0, width: 22, height: 22, borderRadius: '50%', background: colors.accent, color: isDark ? '#000' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>4</span>
                <div><strong>Choisis ton son :</strong> onglet Audio → ton micro (ou ta sortie DJ) + codec <strong>MP3 / 128 kbps</strong>.</div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <span style={{ flexShrink: 0, width: 22, height: 22, borderRadius: '50%', background: colors.accent, color: isDark ? '#000' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>5</span>
                <div><strong>Lance</strong> le gros bouton rond ▶ de BUTT, puis clique « Passer en direct » ci-dessus. Tes auditeurs t'entendent !</div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <span style={{ flexShrink: 0, width: 22, height: 22, borderRadius: '50%', background: colors.accent, color: isDark ? '#000' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900 }}>6</span>
                <div><strong>Pour arrêter :</strong> coupe BUTT (re-clic ▶), puis « Arrêter le direct » → l'auto-DJ reprend tout seul.</div>
              </div>
            </div>

            <p style={{ margin: '16px 0 0 0', fontSize: 12, color: colors.textMuted }}>
              💡 <strong>Logiciel DJ</strong> (VirtualDJ, Traktor, Serato…) ? Installe un câble virtuel (VB-Cable) et choisis-le comme « Audio device » dans BUTT.<br/>
              🛠️ <strong>Ça ne marche pas ?</strong> Vérifie : port {streamPort} (pas 8000), mot de passe exact, et le bon micro sélectionné.
            </p>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 24, borderBottom: `1px solid ${colors.border}`, paddingBottom: 12, overflowX: 'auto', flexWrap: 'nowrap' }}>
        {[
          { id: 'musics', label: 'radioManager.tabMusics' },
          { id: 'private', label: 'radioManager.tabPrivate' },
          { id: 'jingles', label: 'radioManager.tabJingles' },
          { id: 'schedules', label: 'radioManager.tabSchedules' },
          { id: 'rules', label: 'radioManager.tabRules' },
          { id: 'appearance', label: 'radioManager.tabAppearance' },
        ].map(tab => (
          <button key={tab.id} onClick={() => setRadioTab(tab.id as any)} className={`dash-tab ${radioTab === tab.id ? 'active' : ''}`} style={{ whiteSpace: 'nowrap' }}>{translate(tab.label)}</button>
        ))}
      </div>

      {radioTab === 'rules' ? (
        <div className="dash-card" style={{ padding: 32, maxWidth: 800 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>{translate('radioManager.rulesTitle')}</h2>
            <button onClick={() => setRadioTab('musics')} className="dash-btn dash-btn-secondary">{translate('radioManager.backToMusic')}</button>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            
            {/* SECTION : CROSSFADE / FONDU */}
            <div style={{ padding: 20, background: colors.inputBg, borderRadius: 12, border: `1px solid ${colors.border}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700 }}>{translate('radioManager.crossfadeTitle')}</h3>
                  <p style={{ margin: 0, fontSize: 13, color: colors.textMuted, maxWidth: 500 }}>{translate('radioManager.crossfadeDesc')}</p>
                </div>
                <label style={{ position: 'relative', display: 'inline-block', width: 50, height: 26, cursor: 'pointer' }}>
                  <input type="checkbox" checked={crossfadeEnabled} onChange={(e) => setCrossfadeEnabled(e.target.checked)} style={{ opacity: 0, width: 0, height: 0 }} />
                  <span style={{ position: 'absolute', inset: 0, background: crossfadeEnabled ? colors.accent : colors.border, borderRadius: 13, transition: '0.2s' }}>
                    <span style={{ position: 'absolute', height: 20, width: 20, left: crossfadeEnabled ? 26 : 3, bottom: 3, background: crossfadeEnabled ? colors.bg : '#ffffff', borderRadius: '50%', transition: '0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.35)' }} />
                  </span>
                </label>
              </div>
              {crossfadeEnabled && (
                <div style={{ marginTop: 20, paddingTop: 20, borderTop: `1px solid ${colors.border}` }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{translate('radioManager.crossfadeDurationLabel')}</label>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <input 
                      type="range" 
                      min="1" 
                      max="10" 
                      step="1" 
                      value={crossfadeDuration} 
                      onChange={(e) => setCrossfadeDuration(Number(e.target.value))} 
                      style={{ flex: 1, accentColor: colors.accent }} 
                    />
                    <span style={{ fontSize: 16, fontWeight: 800, width: 40, textAlign: 'right' }}>{crossfadeDuration}s</span>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION : LIMITEUR ANTI-SATURATION */}
            <div style={{ padding: 20, background: colors.inputBg, borderRadius: 12, border: `1px solid ${colors.border}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700 }}>{translate('radioManager.limiterTitle')}</h3>
                  <p style={{ margin: 0, fontSize: 13, color: colors.textMuted, maxWidth: 500 }}>{translate('radioManager.limiterDesc')}</p>
                </div>
                <label style={{ position: 'relative', display: 'inline-block', width: 50, height: 26, cursor: 'pointer' }}>
                  <input type="checkbox" checked={limiterEnabled} onChange={(e) => setLimiterEnabled(e.target.checked)} style={{ opacity: 0, width: 0, height: 0 }} />
                  <span style={{ position: 'absolute', inset: 0, background: limiterEnabled ? colors.accent : colors.border, borderRadius: 13, transition: '0.2s' }}>
                    <span style={{ position: 'absolute', height: 20, width: 20, left: limiterEnabled ? 26 : 3, bottom: 3, background: limiterEnabled ? colors.bg : '#ffffff', borderRadius: '50%', transition: '0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.35)' }} />
                  </span>
                </label>
              </div>
              {limiterEnabled && (
                <div style={{ marginTop: 20, paddingTop: 20, borderTop: `1px solid ${colors.border}`, fontSize: 12, color: colors.textMuted }}>
                  {translate('radioManager.limiterNote')}
                </div>
              )}
            </div>

            <div style={{ padding: 20, background: colors.inputBg, borderRadius: 12, border: `1px solid ${colors.border}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700 }}>{translate('radioManager.noRepeatTitle')}</h3>
                  <p style={{ margin: 0, fontSize: 13, color: colors.textMuted, maxWidth: 500 }}>{translate('radioManager.noRepeatDesc')}</p>
                </div>
                <label style={{ position: 'relative', display: 'inline-block', width: 50, height: 26, cursor: 'pointer' }}>
                  <input type="checkbox" checked={noRepeatEnabled} onChange={(e) => setNoRepeatEnabled(e.target.checked)} style={{ opacity: 0, width: 0, height: 0 }} />
                  <span style={{ position: 'absolute', inset: 0, background: noRepeatEnabled ? colors.accent : colors.border, borderRadius: 13, transition: '0.2s' }}>
                    <span style={{ position: 'absolute', height: 20, width: 20, left: noRepeatEnabled ? 26 : 3, bottom: 3, background: noRepeatEnabled ? colors.bg : '#ffffff', borderRadius: '50%', transition: '0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.35)' }} />
                  </span>
                </label>
              </div>
              {noRepeatEnabled && (
                <div style={{ marginTop: 20, paddingTop: 20, borderTop: `1px solid ${colors.border}` }}>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{translate('radioManager.minDelayLabel')}</label>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <input type="number" value={noRepeatMinutes} onChange={(e) => setNoRepeatMinutes(Number(e.target.value))} min={1} max={1440} className="dash-input" style={{ width: 100, fontSize: 16, fontWeight: 700, textAlign: 'center' }} />
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{translate('radioManager.minutes')}</span>
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: 20, background: colors.inputBg, borderRadius: 12, border: `1px solid ${colors.border}` }}>
              <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 700 }}>{translate('radioManager.jingleFreqTitle')}</h3>
              <p style={{ margin: '0 0 16px 0', fontSize: 13, color: colors.textMuted }}>{translate('radioManager.jingleFreqDesc')}</p>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <input type="number" value={jingleInterval} onChange={(e) => setJingleInterval(Number(e.target.value))} min={1} className="dash-input" style={{ width: 100, fontSize: 16, fontWeight: 700, textAlign: 'center' }} />
                <span style={{ fontSize: 14, fontWeight: 600 }}>{translate('radioManager.minutes')}</span>
                <span style={{ fontSize: 12, color: colors.textMuted }}>{translate('radioManager.jingleFreqNote', { interval: jingleInterval })}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={handleSaveRules} disabled={saving} className="dash-btn dash-btn-primary">
                {saving ? translate('radioManager.saving') : translate('radioManager.saveRules')}
              </button>
            </div>
          </div>
        </div>
      ) : radioTab === 'appearance' ? (
        <div className="dash-card" style={{ padding: 32, maxWidth: 800 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>{translate('radioManager.customization')}</h2>
            <button onClick={() => setRadioTab('musics')} className="dash-btn dash-btn-secondary">{translate('radioManager.backToMusic')}</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
            
            <div>
              <h3 style={{ margin: '0 0 12px 0', fontSize: 14, fontWeight: 600 }}>{translate('radioManager.radioLogo')}</h3>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                <label className="dropzone" style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 500, color: colors.textMuted }}>{uploadingLogo ? translate('radioManager.upload') : translate('radioManager.chooseImage')}</div>
                  <input type="file" accept="image/*" onChange={handleLogoUpload} disabled={uploadingLogo} style={{ display: 'none' }} />
                </label>
                {radioLogoUrl && (
                  <div style={{ position: 'relative', width: 80, height: 80, borderRadius: 6, overflow: 'hidden', border: `1px solid ${colors.border}` }}>
                    <img src={radioLogoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <button onClick={() => setRadioLogoUrl('')} style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.7)', color: 'white', border: 'none', borderRadius: 4, width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 10 }}>✕</button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 style={{ margin: '0 0 12px 0', fontSize: 14, fontWeight: 600 }}>{translate('radioManager.instructions')}</h3>
              <textarea placeholder={translate('radioManager.instructionsPlaceholder')} value={radioInstructions} onChange={(e) => setRadioInstructions(e.target.value)} rows={3} className="dash-input" style={{ resize: 'vertical' }} />
            </div>

            <div>
              <h3 style={{ margin: '0 0 12px 0', fontSize: 14, fontWeight: 600 }}>{translate('radioManager.equalizerColor')}</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <input type="color" value={radioVisualizerColor} onChange={(e) => setRadioVisualizerColor(e.target.value)} style={{ width: 50, height: 50, padding: 0, background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: 8 }} />
                <input type="text" value={radioVisualizerColor} onChange={(e) => setRadioVisualizerColor(e.target.value)} className="dash-input" style={{ flex: 1, fontFamily: 'monospace' }} />
              </div>
            </div>

            <div style={{ padding: 20, background: colors.inputBg, borderRadius: 12, border: `1px solid ${colors.border}` }}>
              <h3 style={{ margin: '0 0 6px 0', fontSize: 15, fontWeight: 700 }}>{translate('radioManager.titleTwoTone')}</h3>
              <p style={{ margin: '0 0 16px 0', fontSize: 12, color: colors.textMuted }}>{translate('radioManager.titleTwoToneDesc')}</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6, color: colors.textMuted }}>{translate('radioManager.color1')}</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <input type="color" value={radioTitleColorStart} onChange={(e) => setRadioTitleColorStart(e.target.value)} style={{ width: 44, height: 44, padding: 0, background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: 8 }} />
                    <input type="text" value={radioTitleColorStart} onChange={(e) => setRadioTitleColorStart(e.target.value)} className="dash-input" style={{ flex: 1, fontFamily: 'monospace' }} />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6, color: colors.textMuted }}>{translate('radioManager.color2')}</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <input type="color" value={radioTitleColor} onChange={(e) => setRadioTitleColor(e.target.value)} style={{ width: 44, height: 44, padding: 0, background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: 8 }} />
                    <input type="text" value={radioTitleColor} onChange={(e) => setRadioTitleColor(e.target.value)} className="dash-input" style={{ flex: 1, fontFamily: 'monospace' }} />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, marginBottom: 8, color: colors.textMuted }}>
                    <span>{translate('radioManager.coloredZone')}</span>
                    <span>{radioTitleSplitStart}% → {radioTitleSplitEnd}%</span>
                  </label>
                  <div className="dual-range" style={{ position: 'relative', height: 32 }}>
                    <div style={{ position: 'absolute', top: 14, left: 0, right: 0, height: 4, background: colors.border, borderRadius: 2 }} />
                    <div style={{ position: 'absolute', top: 14, left: `${radioTitleSplitStart}%`, width: `${radioTitleSplitEnd - radioTitleSplitStart}%`, height: 4, background: `linear-gradient(90deg, ${radioTitleColorStart}, ${radioTitleColor})`, borderRadius: 2 }} />
                    <input type="range" min="0" max="100" value={radioTitleSplitStart} onChange={(e) => setRadioTitleSplitStart(Math.min(Number(e.target.value), radioTitleSplitEnd - 1))} style={{ position: 'absolute', top: 0, left: 0, width: '100%', background: 'transparent', pointerEvents: 'none', WebkitAppearance: 'none', appearance: 'none' }} />
                    <input type="range" min="0" max="100" value={radioTitleSplitEnd} onChange={(e) => setRadioTitleSplitEnd(Math.max(Number(e.target.value), radioTitleSplitStart + 1))} style={{ position: 'absolute', top: 0, left: 0, width: '100%', background: 'transparent', pointerEvents: 'none', WebkitAppearance: 'none', appearance: 'none' }} />
                    <style>{`
                      .dual-range input::-webkit-slider-thumb { pointer-events: auto; -webkit-appearance: none; appearance: none; width: 16px; height: 16px; border-radius: 50%; background: #fff; border: 2px solid ${colors.accent}; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,0.4); }
                      .dual-range input::-moz-range-thumb { pointer-events: auto; width: 16px; height: 16px; border-radius: 50%; background: #fff; border: 2px solid ${colors.accent}; cursor: pointer; }
                    `}</style>
                  </div>
                </div>

                <div style={{ padding: 12, borderRadius: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 18, fontWeight: 900, letterSpacing: '1px', background: `linear-gradient(90deg, ${radioTitleColorStart} 0%, ${radioTitleColorStart} ${radioTitleSplitStart}%, ${radioTitleColor} ${radioTitleSplitStart}%, ${radioTitleColor} ${radioTitleSplitEnd}%, ${radioTitleColorStart} ${radioTitleSplitEnd}%, ${radioTitleColorStart} 100%)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{radioName}</span>
                </div>
              </div>

              <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${colors.border}`, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6, color: colors.textMuted }}>Nom de la radio</label>
                  <input type="text" value={radioName} onChange={(e) => setRadioName(e.target.value)} className="dash-input" placeholder="Ex: ELEKTRAQ Radio" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6, color: colors.textMuted }}>Texte avant le nom</label>
                  <input type="text" value={radioTitleText} onChange={(e) => setRadioTitleText(e.target.value)} className="dash-input" placeholder="Ex: Le son de" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6, color: colors.textMuted }}>Slogan</label>
                  <input type="text" value={radioSlogan} onChange={(e) => setRadioSlogan(e.target.value)} className="dash-input" placeholder="Play the Beat..." />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 8, color: colors.textMuted }}>Typographie</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
                    {RADIO_FONTS.map((f) => (
                      <button key={f.id} type="button" onClick={() => setRadioFont(f.id)} style={{ padding: '12px 10px', borderRadius: 8, border: `1px solid ${radioFont === f.id ? colors.accent : colors.border}`, background: radioFont === f.id ? colors.inputBg : 'transparent', color: colors.textMain, cursor: 'pointer', fontFamily: `'${f.family}', sans-serif`, fontWeight: 700, fontSize: 14, textAlign: 'center', lineHeight: 1.2 }}>
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* FOND PAGE WEB */}
            <div>
              <h3 style={{ margin: '0 0 12px 0', fontSize: 14, fontWeight: 600 }}>Fond d'écran (Page Web)</h3>
              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <button onClick={() => setRadioBgType('animated')} className={`dash-tab ${radioBgType === 'animated' ? 'active' : ''}`} style={{ flex: 1 }}>Animé</button>
                <button onClick={() => setRadioBgType('image')} className={`dash-tab ${radioBgType === 'image' ? 'active' : ''}`} style={{ flex: 1 }}>Image</button>
                <button onClick={() => setRadioBgType('video')} className={`dash-tab ${radioBgType === 'video' ? 'active' : ''}`} style={{ flex: 1 }}>Vidéo</button>
              </div>

              {radioBgType === 'animated' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
                  {[
                    { id: 'aurora', label: '✨ Aurora' },
                    { id: 'grid', label: '🕹️ Grille' },
                    { id: 'waves', label: '🌊 Vagues' },
                    { id: 'stars', label: '⭐ Étoiles' }
                  ].map(anim => (
                    <button
                      key={anim.id}
                      onClick={() => setRadioBgAnimation(anim.id)}
                      className={`dash-tab ${radioBgAnimation === anim.id ? 'active' : ''}`}
                      style={{ fontSize: 11, padding: '8px 4px' }}
                    >
                      {anim.label}
                    </button>
                  ))}
                </div>
              )}
              
              {radioBgType !== 'animated' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <label className="dropzone" style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: colors.textMuted }}>{uploadingBg ? 'Upload...' : 'Choisir un fichier'}</div>
                      <input type="file" accept={radioBgType === 'video' ? 'video/*' : 'image/*'} onChange={handleBgUpload} disabled={uploadingBg} style={{ display: 'none' }} />
                    </label>
                    <input type="url" placeholder="Ou lien direct..." value={radioBgUrl} onChange={(e) => setRadioBgUrl(e.target.value)} className="dash-input" style={{ flex: 2 }} />
                  </div>
                  {radioBgUrl && (
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, fontWeight: 500 }}>
                        <span>Opacité</span>
                        <span>{Math.round(radioBgOpacity * 100)}%</span>
                      </div>
                      <input type="range" min="0" max="1" step="0.05" value={radioBgOpacity} onChange={(e) => setRadioBgOpacity(Number(e.target.value))} style={{ width: '100%', accentColor: radioVisualizerColor }} />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* FOND PLAYER POPUP */}
            <div style={{ borderTop: `1px solid ${colors.border}`, paddingTop: 24 }}>
              <h3 style={{ margin: '0 0 12px 0', fontSize: 14, fontWeight: 600 }}>Fond du Player Popup</h3>
              <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <button onClick={() => setPlayerBgType('color')} className={`dash-tab ${playerBgType === 'color' ? 'active' : ''}`} style={{ flex: 1 }}>Couleur</button>
                <button onClick={() => setPlayerBgType('animated')} className={`dash-tab ${playerBgType === 'animated' ? 'active' : ''}`} style={{ flex: 1 }}>Animé</button>
                <button onClick={() => setPlayerBgType('image')} className={`dash-tab ${playerBgType === 'image' ? 'active' : ''}`} style={{ flex: 1 }}>Image</button>
                <button onClick={() => setPlayerBgType('video')} className={`dash-tab ${playerBgType === 'video' ? 'active' : ''}`} style={{ flex: 1 }}>Vidéo</button>
              </div>

              {playerBgType === 'animated' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
                  {[
                    { id: 'aurora', label: '✨ Aurora' },
                    { id: 'grid', label: '🕹️ Grille' },
                    { id: 'waves', label: '🌊 Vagues' },
                    { id: 'stars', label: '⭐ Étoiles' }
                  ].map(anim => (
                    <button
                      key={anim.id}
                      onClick={() => setPlayerBgAnimation(anim.id)}
                      className={`dash-tab ${playerBgAnimation === anim.id ? 'active' : ''}`}
                      style={{ fontSize: 11, padding: '8px 4px' }}
                    >
                      {anim.label}
                    </button>
                  ))}
                </div>
              )}

              {playerBgType === 'color' && (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <input type="color" value={playerBgValue} onChange={(e) => setPlayerBgValue(e.target.value)} style={{ width: 50, height: 50, padding: 0, background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: 8 }} />
                  <input type="text" value={playerBgValue} onChange={(e) => setPlayerBgValue(e.target.value)} className="dash-input" style={{ flex: 1, fontFamily: 'monospace' }} />
                </div>
              )}

              {(playerBgType === 'image' || playerBgType === 'video') && (
                <div style={{ display: 'flex', gap: 12 }}>
                  <label className="dropzone" style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: colors.textMuted }}>{uploadingPlayerBg ? 'Upload...' : 'Choisir un fichier'}</div>
                    <input type="file" accept={playerBgType === 'video' ? 'video/*' : 'image/*'} onChange={handlePlayerBgUpload} disabled={uploadingPlayerBg} style={{ display: 'none' }} />
                  </label>
                  <input type="url" placeholder="Ou lien..." value={playerBgValue} onChange={(e) => setPlayerBgValue(e.target.value)} className="dash-input" style={{ flex: 2 }} />
                </div>
              )}
            </div>

            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={handleSaveBackground} disabled={saving} className="dash-btn dash-btn-primary">
                {saving ? translate('radioManager.saving') : translate('radioManager.saveChanges')}
              </button>
            </div>
          </div>
        </div>
      ) : radioTab === 'schedules' ? (
        <div className="dash-card" style={{ overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${colors.border}` }}>
            <h2 style={{ margin: 0, fontSize: 16 }}>{translate('radioManager.scheduling')}</h2>
            <button onClick={() => setShowScheduleModal(true)} className="dash-btn dash-btn-primary">{translate('radioManager.newProgram')}</button>
          </div>
          <table className="dash-table">
            <thead><tr><th>{translate('radioManager.colName')}</th><th>{translate('radioManager.colHours')}</th><th>{translate('radioManager.colDays')}</th><th>{translate('radioManager.colPlaylist')}</th><th style={{ textAlign: 'right' }}>{translate('radioManager.colActions')}</th></tr></thead>
            <tbody>
              {schedules.length === 0 ? (
                <tr><td colSpan={5} style={{ padding: 40, textAlign: 'center', color: colors.textMuted }}>{translate('radioManager.noProgram')}</td></tr>
              ) : (
                schedules.map(s => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>{s.title}</td>
                    <td style={{ color: colors.textMuted }}>{s.start_time.slice(0, 5)} - {s.end_time.slice(0, 5)}</td>
                    <td style={{ fontSize: 12, color: colors.textMuted }}>{s.days && s.days.length > 0 ? s.days.map((d: string) => ['L','M','M','J','V','S','D'][parseInt(d)-1]).join(', ') : translate('radioManager.everyDay')}</td>
                    <td>{s.playlists?.name || '-'}</td>
                    <td style={{ textAlign: 'right' }}><button onClick={() => handleDeleteSchedule(s.id)} className="dash-btn dash-btn-danger" style={{ padding: '4px 8px', fontSize: 12 }}>{translate('radioManager.delete')}</button></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>
          
          <div style={{ width: 300, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div className="dash-card" style={{ padding: 20 }}>
              {/* ✅ TITRE DYNAMIQUE */}
              <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 16px 0' }}>
                {radioTab === 'jingles' ? translate('radioManager.importJingles') : translate('radioManager.importSongs')}
              </h3>
              
              <label 
                className="dropzone" 
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8, height: 120, cursor: uploading ? 'wait' : 'pointer', border: dragActive ? `2px dashed ${colors.accent}` : undefined, background: dragActive ? 'rgba(148,199,72,0.08)' : undefined }}
                onDragOver={(e) => { e.preventDefault(); if (!uploading) setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => { e.preventDefault(); setDragActive(false); if (!uploading) handleBulkUpload(e.dataTransfer.files); }}
              >
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={colors.textMuted} strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                <span style={{ fontSize: 13, fontWeight: 500, color: colors.textMuted }}>{uploading ? translate('radioManager.import') : dragActive ? 'Déposez les fichiers ici' : translate('radioManager.clickDrop')}</span>
                <input type="file" accept="audio/*" multiple onChange={(e) => handleBulkUpload(e.target.files)} disabled={uploading} style={{ display: 'none' }} />
              </label>
              
              {uploading && uploadProgress > 0 && (
                <div style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: colors.textMuted, marginBottom: 4 }}><span>{translate('radioManager.upload')}</span><span>{uploadProgress}%</span></div>
                  <div style={{ width: '100%', height: 6, background: colors.inputBg, borderRadius: 3, overflow: 'hidden' }}><div style={{ width: `${uploadProgress}%`, height: '100%', background: colors.accent, transition: 'width 0.2s' }} /></div>
                </div>
              )}

              {radioTab !== 'jingles' && radioTab !== 'private' && (
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginTop: 14, fontSize: 12, color: colors.textMuted, cursor: 'pointer', fontWeight: 600, lineHeight: 1.5 }}>
                  <input type="checkbox" checked={importPrivate} onChange={(e) => setImportPrivate(e.target.checked)} style={{ marginTop: 2, accentColor: '#ffb020', width: 16, height: 16, flexShrink: 0, cursor: 'pointer' }} />
                  <span>{translate('radioManager.privateTitle')}</span>
                </label>
              )}

              {/* ✅ ON CACHE LA PLAYLIST SI ON EST SUR LES JINGLES */}
              {radioTab !== 'jingles' && radioTab !== 'private' && (
                <div style={{ marginTop: 16 }}>
                  <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6, fontWeight: 600 }}>{translate('radioManager.destPlaylist')}</label>
                  <select value={uploadPlaylistId} onChange={(e) => setUploadPlaylistId(e.target.value)} className="dash-input" style={{ fontSize: 12, padding: '8px' }}>
                    <option value="">{translate('radioManager.unclassified')}</option>
                    {myPlaylists.map(p => <option key={p.id} value={p.id}>📁 {p.name}</option>)}
                  </select>
                </div>
              )}

              {/* ✅ PLAYLIST À DIFFUSER SUR LA RADIO */}
              {radioTab !== 'jingles' && radioTab !== 'private' && (
                <div style={{ marginTop: 16 }}>
                  <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6, fontWeight: 600 }}>{translate('radioManager.airPlaylist')}</label>
                  <select value={radioPlaylistId} onChange={(e) => setRadioPlaylistId(e.target.value)} className="dash-input" style={{ fontSize: 12, padding: '8px' }}>
                    <option value="">{translate('radioManager.choosePlaylist')}</option>
                    {myPlaylists.map(p => <option key={p.id} value={p.id}>📁 {p.name}</option>)}
                  </select>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button onClick={() => applyPlaylistToRadio(true)} disabled={saving || !radioPlaylistId} className="dash-btn dash-btn-primary" style={{ flex: 1, fontSize: 12 }}>{translate('radioManager.putOnAir')}</button>
                    <button onClick={() => applyPlaylistToRadio(false)} disabled={saving || !radioPlaylistId} className="dash-btn dash-btn-secondary" style={{ flex: 1, fontSize: 12 }}>{translate('radioManager.remove')}</button>
                  </div>
                </div>
              )}
            </div>

            {/* ✅ ON CACHE LES CATÉGORIES SI ON EST SUR LES JINGLES */}
            {radioTab !== 'jingles' && radioTab !== 'private' && (
              <div className="dash-card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 12px 0' }}>{translate('radioManager.categories')}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 300, overflowY: 'auto' }}>
                  <button onClick={() => setFilterGenre('all')} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: filterGenre === 'all' ? colors.inputBg : 'transparent', border: 'none', borderRadius: 4, fontSize: 13, fontWeight: filterGenre === 'all' ? 700 : 500, color: colors.textMain, cursor: 'pointer' }}><span>{translate('radioManager.all')}</span><span style={{ color: colors.textMuted }}>{myTracks.filter(t => !t.is_jingle).length}</span></button>
                  {availableGenres.map(genre => (
                    <button key={genre} onClick={() => setFilterGenre(genre)} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: filterGenre === genre ? colors.inputBg : 'transparent', border: 'none', borderRadius: 4, fontSize: 13, fontWeight: filterGenre === genre ? 700 : 500, color: colors.textMain, cursor: 'pointer' }}><span>{genre}</span><span style={{ color: colors.textMuted }}>{myTracks.filter(t => !t.is_jingle && t.genre === genre).length}</span></button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="dash-card" style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: `1px solid ${colors.border}`, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={colors.textMuted} strokeWidth="2" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                <input type="text" placeholder={translate('radioManager.search')} value={radioSearch} onChange={(e) => setRadioSearch(e.target.value)} className="dash-input" style={{ paddingLeft: 36 }} />
              </div>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as any)} className="dash-input" style={{ width: 'auto', minWidth: 140, fontSize: 12 }}><option value="all">{translate('radioManager.all')}</option><option value="in_radio">{translate('radioManager.inRadio')}</option><option value="off_radio">{translate('radioManager.offRadio')}</option></select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="dash-input" style={{ width: 'auto', minWidth: 140, fontSize: 12 }}><option value="date">{translate('radioManager.recent')}</option><option value="title">{translate('radioManager.byTitle')}</option><option value="artist">{translate('radioManager.byArtist')}</option><option value="bpm">{translate('radioManager.byBpm')}</option></select>
              <span style={{ fontSize: 12, color: colors.textMuted, fontWeight: 500 }}>{filteredRadioTracks.length} {translate('radioManager.items')}</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="dash-table">
                <thead><tr><th style={{ width: 40 }}><input type="checkbox" checked={selectedTracks.length === currentTracks.length && currentTracks.length > 0} onChange={toggleSelectAll} style={{ cursor: 'pointer', accentColor: colors.accent }} /></th><th style={{ width: 40 }}></th><th>{translate('radioManager.colTitle')}</th><th>{translate('radioManager.colArtist')}</th><th>{translate('radioManager.colGenre')}</th><th>{translate('radioManager.colInRadio')}</th><th style={{ textAlign: 'right' }}>{translate('radioManager.colActions')}</th></tr></thead>
                <tbody>
                  {currentTracks.map(track => (
                    <tr key={track.id} className={selectedTracks.includes(track.id) ? 'selected' : ''}>
                      <td><input type="checkbox" checked={selectedTracks.includes(track.id)} onChange={() => toggleSelectTrack(track.id)} style={{ cursor: 'pointer', accentColor: colors.accent }} /></td>
                      <td><button onClick={() => setPreviewTrack(track)} style={{ width: 24, height: 24, borderRadius: '50%', background: colors.inputBg, border: `1px solid ${colors.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg></button></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          {/* ✅ AFFICHAGE DE L'IMAGE OU D'UNE ICÔNE PAR DÉFAUT */}
                          <div style={{ 
                            width: 36, height: 36, borderRadius: 4, flexShrink: 0,
                            background: track.cover_url ? `url(${track.cover_url}) center/cover` : colors.inputBg,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16
                          }}>
                            {!track.cover_url && (radioTab === 'jingles' ? '🎙️' : '🎵')}
                          </div>
                          <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 200 }}>{track.title}</div>
                        </div>
                      </td>
                      <td style={{ color: colors.textMuted }}>{track.artist}{radioTab === 'musics' && profileUsername && track.artist && track.artist.trim().toLowerCase() !== profileUsername.toLowerCase() && (<span title={translate('radioManager.rightsUnverified')} style={{ display: 'inline-flex', alignItems: 'center', marginTop: 4, fontSize: 10, color: '#ffb020', background: 'rgba(255,176,32,0.1)', border: '1px solid rgba(255,176,32,0.35)', padding: '2px 8px', borderRadius: 10, fontWeight: 800 }}>{translate('radioManager.rightsUnverified')}</span>)}</td>
                      <td><span style={{ fontSize: 11, background: colors.inputBg, padding: '2px 8px', borderRadius: 4, border: `1px solid ${colors.border}` }}>{track.genre || translate('radioManager.unknown')}</span></td>
                      <td><button onClick={() => toggleRadioStatus(track.id, track.in_radio)} style={{ width: 36, height: 20, borderRadius: 10, background: track.in_radio ? colors.success : colors.border, border: 'none', cursor: 'pointer', position: 'relative' }}><div style={{ width: 14, height: 14, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: track.in_radio ? 19 : 3, transition: 'left 0.2s' }} /></button></td>
                      <td style={{ textAlign: 'right' }}><div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><button onClick={() => handleDeleteTrack(track.id)} style={{ background: 'transparent', border: `1px solid ${colors.border}`, borderRadius: 4, width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: colors.danger }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {currentTracks.length === 0 && <div style={{ padding: 60, textAlign: 'center', color: colors.textMuted }}><div style={{ fontSize: 40, marginBottom: 12 }}>🎵</div><p>{translate('radioManager.noItems')}</p></div>}
            </div>
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, padding: 16, borderTop: `1px solid ${colors.border}` }}>
                <button onClick={() => setRadioPage(p => Math.max(1, p - 1))} disabled={radioPage === 1} className="dash-btn dash-btn-secondary" style={{ padding: '4px 12px' }}>←</button>
                <span style={{ fontSize: 12, color: colors.textMuted }}>{translate('radioManager.page', { page: radioPage, total: totalPages })}</span>
                <button onClick={() => setRadioPage(p => Math.min(totalPages, p + 1))} disabled={radioPage === totalPages} className="dash-btn dash-btn-secondary" style={{ padding: '4px 12px' }}>→</button>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedTracks.length > 0 && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: colors.panelBg, border: `1px solid ${colors.accent}`, borderRadius: 16, padding: '12px 20px', boxShadow: '0 10px 40px rgba(255, 255, 255, 0.3)', display: 'flex', alignItems: 'center', gap: 16, zIndex: 999, backdropFilter: 'blur(20px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ background: colors.accent, color: isDark ? '#000' : '#fff', fontWeight: 900, fontSize: 12, padding: '4px 10px', borderRadius: 10 }}>{selectedTracks.length}</span><span style={{ fontSize: 13, fontWeight: 600 }}>{translate('radioManager.selected')}</span></div>
          <div style={{ width: 1, height: 24, background: colors.border }} />
          <button onClick={() => bulkToggleRadio(true)} disabled={saving} className="dash-btn dash-btn-secondary" style={{ borderColor: colors.success, color: colors.success, fontSize: 12 }}>{translate('radioManager.enable')}</button>
          <button onClick={() => bulkToggleRadio(false)} disabled={saving} className="dash-btn dash-btn-secondary" style={{ borderColor: colors.textMuted, color: colors.textMuted, fontSize: 12 }}>{translate('radioManager.disable')}</button>
          <button onClick={bulkDelete} disabled={saving} className="dash-btn dash-btn-danger" style={{ fontSize: 12 }}>{translate('radioManager.bulkDelete')}</button>
          <button onClick={() => setSelectedTracks([])} style={{ background: 'transparent', border: 'none', color: colors.textMuted, cursor: 'pointer', fontSize: 18 }}>✕</button>
        </div>
      )}

      {previewTrack && (
        <div style={{ position: 'fixed', bottom: 20, right: 20, background: colors.panelBg, padding: 16, borderRadius: 12, border: `1px solid ${colors.accent}`, boxShadow: '0 10px 30px rgba(0,0,0,0.5)', zIndex: 998, display: 'flex', alignItems: 'center', gap: 16 }}>
          <div><div style={{ fontSize: 14, fontWeight: 700 }}>{previewTrack.title}</div><div style={{ fontSize: 12, color: colors.textMuted }}>{previewTrack.artist}</div></div>
          <audio ref={previewAudioRef} src={previewTrack.audio_url} controls autoPlay style={{ height: 36 }} />
          <button onClick={() => setPreviewTrack(null)} style={{ background: 'transparent', border: 'none', color: colors.danger, cursor: 'pointer', fontSize: 18 }}>✕</button>
        </div>
      )}

      {showJingleModal && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={(e) => { if (e.target === e.currentTarget) setShowJingleModal(false); }}>
          <div className="dash-card" style={{ padding: 24, width: '100%', maxWidth: 400 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ color: colors.textMain, margin: 0, fontSize: 18 }}>{translate('radioManager.addJingleModal')}</h2>
              <button type="button" onClick={() => setShowJingleModal(false)} style={{ background: 'transparent', border: 'none', color: colors.textMuted, cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>
            <form onSubmit={handleJingleUpload} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <input type="file" accept="audio/*" required onChange={(e) => setJingleForm({...jingleForm, audioFile: e.target.files?.[0] || null})} className="dash-input" />
              <input type="text" placeholder={translate('radioManager.jingleName')} value={jingleForm.title} onChange={e => setJingleForm({...jingleForm, title: e.target.value})} required className="dash-input" />
              <button type="submit" disabled={uploading} className="dash-btn dash-btn-primary">{translate('radioManager.add')}</button>
            </form>
          </div>
        </div>, document.body
      )}

      {showScheduleModal && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={(e) => { if (e.target === e.currentTarget) setShowScheduleModal(false); }}>
          <div className="dash-card" style={{ padding: 24, width: '100%', maxWidth: 500 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ color: colors.textMain, margin: 0, fontSize: 18 }}>{translate('radioManager.newProgramModal')}</h2>
              <button type="button" onClick={() => setShowScheduleModal(false)} style={{ background: 'transparent', border: 'none', color: colors.textMuted, cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>
            <form onSubmit={handleAddSchedule} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <input type="text" placeholder={translate('radioManager.programName')} value={scheduleForm.title} onChange={e => setScheduleForm({...scheduleForm, title: e.target.value})} required className="dash-input" />
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}><label style={{ color: colors.textMuted, fontSize: 12, marginBottom: 4, display: 'block' }}>{translate('radioManager.start')}</label><input type="time" value={scheduleForm.start_time} onChange={e => setScheduleForm({...scheduleForm, start_time: e.target.value})} required className="dash-input" /></div>
                <div style={{ flex: 1 }}><label style={{ color: colors.textMuted, fontSize: 12, marginBottom: 4, display: 'block' }}>{translate('radioManager.end')}</label><input type="time" value={scheduleForm.end_time} onChange={e => setScheduleForm({...scheduleForm, end_time: e.target.value})} required className="dash-input" /></div>
              </div>
              <div>
                <label style={{ color: colors.textMuted, fontSize: 12, marginBottom: 4, display: 'block' }}>{translate('radioManager.broadcastDays')}</label>
                <div style={{ display: 'flex', gap: 4 }}>
                  {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, i) => {
                    const dayNum = (i + 1).toString();
                    const isActive = scheduleForm.days.includes(dayNum);
                    return (<button key={i} type="button" onClick={() => { setScheduleForm(prev => ({ ...prev, days: isActive ? prev.days.filter(x => x !== dayNum) : [...prev.days, dayNum] })); }} style={{ flex: 1, padding: '8px 0', borderRadius: 4, border: `1px solid ${isActive ? colors.accent : colors.border}`, background: isActive ? `${colors.accent}20` : 'transparent', color: colors.textMain, cursor: 'pointer', fontSize: 12, fontWeight: 700 }}>{day}</button>)
                  })}
                </div>
              </div>
              <div>
                <label style={{ color: colors.textMuted, fontSize: 12, marginBottom: 4, display: 'block' }}>{translate('radioManager.playlist')}</label>
                <select value={scheduleForm.playlist_id} onChange={e => setScheduleForm({...scheduleForm, playlist_id: e.target.value})} required className="dash-input">
                  <option value="">{translate('radioManager.select')}</option>
                  {myPlaylists.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <button type="submit" disabled={uploading} className="dash-btn dash-btn-primary">{translate('radioManager.create')}</button>
            </form>
          </div>
        </div>, document.body
      )}
    </div>
  );
};