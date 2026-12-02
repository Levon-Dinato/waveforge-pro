// src/pages/SettingsPage.tsx
import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { parseBlob } from 'music-metadata-browser';
import { supabase, AUDIO_BUCKET } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { PayPalButton } from '../components/PayPalButton';
import { PremiumStats } from '../components/PremiumStats';
import { useTranslation } from 'react-i18next';

const getEmbedUrl = (url: string) => {
  if (!url) return '';
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    let videoId = '';
    if (url.includes('youtu.be/')) videoId = url.split('youtu.be/')[1].split('?')[0];
    else if (url.includes('shorts/')) videoId = url.split('shorts/')[1].split('?')[0];
    else if (url.includes('watch?v=')) videoId = url.split('watch?v=')[1].split('&')[0];
    return `https://www.youtube.com/embed/${videoId}`;
  }
  if (url.includes('tiktok.com')) {
    const match = url.match(/\/video\/(\d+)/);
    if (match) return `https://www.tiktok.com/player/v1/${match[1]}`;
  }
  return url;
};

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  
  const [isPremium, setIsPremium] = useState(false);
  const [djVerif, setDjVerif] = useState({ status: 'none', club_name: '', sound_system: '', city: '' });
  const [djSubmitting, setDjSubmitting] = useState(false);
  const [djMessage, setDjMessage] = useState('');
  const [myTracks, setMyTracks] = useState<any[]>([]);
  const [myShorts, setMyShorts] = useState<any[]>([]);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  
  // Modales
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showShortLinkInput, setShowShortLinkInput] = useState(false);
  const [shortLinkInput, setShortLinkInput] = useState('');

  // Formulaires d'upload
  const [uploadForm, setUploadForm] = useState({ 
    title: '', artist: '', genre: '', bpm: '', song_key: '',
    purchase_url: '', embed_code: '', player_bg_color: '#000000', player_bg_image_url: '',
    is_downloadable: true 
  });
  
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [uploadingPlayerBg, setUploadingPlayerBg] = useState(false);
  const [uploadingShort, setUploadingShort] = useState(false);

  const [editTrackForm, setEditTrackForm] = useState({ 
    title: '', genre: '', bpm: 0, purchase_url: '', embed_code: '',
    player_bg_color: '#000000', player_bg_image_url: '',
    is_downloadable: true
  });
  
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkForm, setLinkForm] = useState({ title: '', artist: '', genre: '', purchase_url: '', cover_url: '', embed_code: '', audio_url: '' });

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingBgImage, setUploadingBgImage] = useState(false);
  const [uploadingVideoSecondary, setUploadingVideoSecondary] = useState(false);
  const [galleryImages, setGalleryImages] = useState<any[]>([]);

  const [currentPage, setCurrentPage] = useState(1);
  const tracksPerPage = 10;

  const [form, setForm] = useState({
    username: '', bio: '', hero_tagline: 'Nouveaux remixes disponibles', hero_title: '', hero_description: '',
    theme_color: '#ffffff', avatar_url: '', background_video_url: '', background_image_url: '', background_video_url_secondary: '',
    font_family: 'Inter',
    instagram_url: '', spotify_url: '', soundcloud_url: '', tiktok_url: '', youtube_url: '',
    beatport_url: '', x_url: '', facebook_url: '',
    booking_email: '',
    parcours_images: [] as string[]
  });

  const [settings, setSettings] = useState({
    duo_title: 'Bio',
    prestations_title: 'Parcours',
    releases_title: 'Dernières Sorties',
    video_overlay_color: '#94c748',
    video_opacity: 0.6,
    parcours_title: 'Un parcours visible, des événements qui parlent.',
    parcours_subtitle: "L'écosystème du DJ indépendant.",
    parcours_description: "ELEKTRAQ n'est pas juste une page web, c'est votre QG numérique...",
    parcours_card_tag: 'POURQUOI NOUS REJOINDRE',
    parcours_card_title: 'La plateforme qui propulse votre son.',
    show_duo: true, show_prestations: true, show_releases: true, show_sidebar_top: true, show_sidebar_dates: true,
    prestations: [
      { title: 'Mastering Audio', desc: 'Une chaîne de mastering pro pour donner de la puissance à tes morceaux...' },
      { title: 'Visibilité & Partage', desc: 'Un feed dynamique...' },
      { title: 'Communauté & Connexion', desc: 'Échangez avec d\'autres producteurs...' },
      { title: 'Liberté Créative', desc: 'Un espace pensé pour vous...' },
    ]
  });

  const colors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    panelBg: isDark ? '#121212' : '#ffffff',
    inputBg: isDark ? '#1f1f1f' : '#f3f4f6', 
    border: isDark ? '#333333' : '#e5e7eb', 
    borderLight: isDark ? '#444444' : '#d1d5db',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#a1a1aa' : '#666666',
    textLight: isDark ? '#d4d4d8' : '#444444',
    primaryBg: isDark ? '#ffffff' : '#1a1a1a',
    primaryText: isDark ? '#000000' : '#ffffff',
  };

  useEffect(() => {
    if (!user) return;
    const fetchProfile = async () => {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (data) {
        setIsPremium(data.is_premium || false);
        setDjVerif({ status: data.dj_verification_status || 'none', club_name: data.dj_club_name || '', sound_system: data.dj_sound_system || '', city: data.dj_city || '' });
        setForm({
          username: data.username || '', bio: data.bio || '',
          hero_tagline: data.hero_tagline || 'Nouveaux remixes disponibles',
          hero_title: data.hero_title || '', hero_description: data.hero_description || '',
          theme_color: data.theme_color || '#ffffff', avatar_url: data.avatar_url || '',
          background_video_url: data.background_video_url || '', background_image_url: data.background_image_url || '', background_video_url_secondary: data.background_video_url_secondary || '',
          font_family: data.settings?.font_family || 'Inter',
          instagram_url: data.instagram_url || '', spotify_url: data.spotify_url || '',
          soundcloud_url: data.soundcloud_url || '', tiktok_url: data.tiktok_url || '',
          youtube_url: data.youtube_url || '', beatport_url: data.beatport_url || '',
          x_url: data.x_url || '', facebook_url: data.facebook_url || '',
          booking_email: data.booking_email || '',
          parcours_images: data.parcours_images || []
        });

        if (data.settings) {
          setSettings(prev => ({
            ...prev,
            ...data.settings,
            prestations: data.settings.prestations || prev.prestations
          }));
        }
      }
      setLoading(false);
    };
    fetchProfile();
  }, [user]);

  const fetchGallery = async () => {
    if (!user) return;
    const { data } = await supabase.from('profile_gallery').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (data) setGalleryImages(data);
  };

  const fetchMyTracks = async () => {
    if (!user) return;
    const { data } = await supabase.from('tracks').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (data) setMyTracks(data);
  };

  const fetchMyShorts = async () => {
    if (!user) return;
    const { data } = await supabase.from('artist_shorts').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (data) setMyShorts(data);
  };

  useEffect(() => { 
    if (user) { fetchGallery(); fetchMyTracks(); fetchMyShorts(); }
  }, [user]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return; setUploadingImage(true);
    try {
      const fileName = `${user?.id}/avatar-${Date.now()}.${file.name.split('.').pop()}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('media').getPublicUrl(fileName);
      setForm(prev => ({ ...prev, avatar_url: data.publicUrl }));
    } catch (error: any) { alert("Erreur : " + error.message); } finally { setUploadingImage(false); }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !user) return;
    if (!file.type.includes('video')) return alert(t('settingsPage.selectVideoFile'));
    setUploadingVideo(true);
    try {
      const fileName = `${user.id}/background-video-${Date.now()}.${file.name.split('.').pop()}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('media').getPublicUrl(fileName);
      setForm(prev => ({ ...prev, background_video_url: data.publicUrl }));
      alert(t('settingsPage.videoUploaded'));
    } catch (error: any) { alert("Erreur d'upload : " + error.message); } finally { setUploadingVideo(false); }
  };

  const handleBackgroundImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !user) return;
    if (!file.type.includes('image')) return alert("Sélectionnez une image.");
    setUploadingBgImage(true);
    try {
      const fileName = `${user.id}/background-image-${Date.now()}.${file.name.split('.').pop()}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('media').getPublicUrl(fileName);
      setForm(prev => ({ ...prev, background_image_url: data.publicUrl }));
    } catch (error: any) { alert("Erreur d'upload : " + error.message); } finally { setUploadingBgImage(false); }
  };

  const handleVideoSecondaryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !user) return;
    if (!file.type.includes('video')) return alert("Sélectionnez une vidéo.");
    setUploadingVideoSecondary(true);
    try {
      const fileName = `${user.id}/background-video-secondary-${Date.now()}.${file.name.split('.').pop()}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('media').getPublicUrl(fileName);
      setForm(prev => ({ ...prev, background_video_url_secondary: data.publicUrl }));
    } catch (error: any) { alert("Erreur d'upload : " + error.message); } finally { setUploadingVideoSecondary(false); }
  };

  const handleShortUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !user) return;
    if (!file.type.includes('video')) return alert(t('settingsPage.selectVideo'));
    setUploadingShort(true);
    try {
      const fileName = `${user.id}/short-${Date.now()}.${file.name.split('.').pop()}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('media').getPublicUrl(fileName);
      const { error: dbError } = await supabase.from('artist_shorts').insert({ user_id: user.id, video_url: data.publicUrl, title: "Nouveau Short" });
      if (dbError) throw dbError;
      fetchMyShorts();
    } catch (error: any) { alert("Erreur d'upload : " + error.message); } finally { setUploadingShort(false); }
  };

  const handleAddShortByLink = async () => {
    if (!user || !shortLinkInput.trim()) return;
    try {
      const { error } = await supabase.from('artist_shorts').insert({ user_id: user.id, video_url: shortLinkInput.trim(), title: t('settingsPage.importedVideo') });
      if (error) throw error;
      fetchMyShorts(); setShortLinkInput(''); setShowShortLinkInput(false);
    } catch (error: any) { alert("Erreur : " + error.message); }
  };

  const handleDeleteShort = async (id: string) => {
    if (!window.confirm(t('settingsPage.confirmDeleteVideo'))) return;
    await supabase.from('artist_shorts').delete().eq('id', id);
    setMyShorts(myShorts.filter(s => s.id !== id));
  };

  const handlePlayerBgUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'edit' | 'upload') => {
    const file = e.target.files?.[0]; if (!file || !user) return; setUploadingPlayerBg(true);
    try {
      const fileName = `${user.id}/player-bg-${Date.now()}.${file.name.split('.').pop()}`;
      const { error: uploadError } = await supabase.storage.from('media').upload(fileName, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from('media').getPublicUrl(fileName);
      if (target === 'edit') setEditTrackForm(prev => ({ ...prev, player_bg_image_url: data.publicUrl }));
      else setUploadForm(prev => ({ ...prev, player_bg_image_url: data.publicUrl }));
    } catch (error: any) { alert("Erreur d'upload : " + error.message); } finally { setUploadingPlayerBg(false); }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files; if (!files || files.length === 0) return; setUploadingGallery(true);
    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        const fileName = `${user?.id}/gallery-${Date.now()}-${Math.random().toString(36).substring(7)}.${file.name.split('.').pop()}`;
        const { error } = await supabase.storage.from('media').upload(fileName, file);
        if (error) throw error;
        const { data } = supabase.storage.from('media').getPublicUrl(fileName);
        return { user_id: user?.id, image_url: data.publicUrl };
      });
      const newImages = await Promise.all(uploadPromises);
      await supabase.from('profile_gallery').insert(newImages);
      fetchGallery();
    } catch (error: any) { alert("Erreur : " + error.message); } finally { setUploadingGallery(false); }
  };

  const handleDeleteGalleryImage = async (id: string, url: string) => {
    if (!window.confirm("Supprimer cette image ?")) return;
    const filePath = url.split('/media/')[1];
    await supabase.storage.from('media').remove([filePath]);
    await supabase.from('profile_gallery').delete().eq('id', id);
    setGalleryImages(galleryImages.filter(img => img.id !== id));
  };

  const handleParcoursUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files; if (!files || files.length === 0 || !user) return; setUploadingGallery(true);
    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        const fileName = `${user.id}/parcours-${Date.now()}-${Math.random().toString(36).substring(7)}.${file.name.split('.').pop()}`;
        const { error } = await supabase.storage.from('media').upload(fileName, file);
        if (error) throw error;
        const { data } = supabase.storage.from('media').getPublicUrl(fileName);
        return data.publicUrl;
      });
      const newUrls = await Promise.all(uploadPromises);
      setForm(prev => ({ ...prev, parcours_images: [...prev.parcours_images, ...newUrls] }));
    } catch (error: any) { alert("Erreur : " + error.message); } finally { setUploadingGallery(false); }
  };

  const handleAudioFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return; setAudioFile(file);
    const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
    let guessArtist = ""; let guessTitle = fileNameWithoutExt; let guessGenre = ""; let guessBpm = "";
    
    if (fileNameWithoutExt.includes(' - ')) {
      const parts = fileNameWithoutExt.split(' - ');
      guessArtist = parts[0].trim(); guessTitle = parts.slice(1).join(' - ').trim();
    }
    const lowerName = fileNameWithoutExt.toLowerCase();
    const bpmMatch = lowerName.match(/(\d{2,3})\s?bpm/);
    if (bpmMatch) guessBpm = bpmMatch[1];
    else { const numMatch = lowerName.match(/(\d{2,3})/); if (numMatch && parseInt(numMatch[1]) >= 60 && parseInt(numMatch[1]) <= 200) guessBpm = numMatch[1]; }

    const genres = ['techno', 'house', 'tech house', 'deep house', 'afro house', 'dance', 'pop', 'hip-hop', 'rap', 'trap', 'dubstep', 'drum and bass', 'dnb', 'trance', 'hardstyle', 'reggaeton', 'latin', 'funk', 'disco', 'electro', 'edm', 'remix'];
    for (const g of genres) { if (lowerName.includes(g)) { guessGenre = g.charAt(0).toUpperCase() + g.slice(1); break; } }

    setUploadForm(prev => ({ ...prev, title: prev.title || guessTitle, artist: prev.artist || guessArtist, genre: prev.genre || guessGenre, bpm: prev.bpm || guessBpm }));

    try {
      const metadata = await parseBlob(file, { skipCovers: false });
      const { common } = metadata;
      setUploadForm(prev => ({ ...prev, title: common.title || prev.title, artist: common.artist || prev.artist, genre: common.genre?.[0] || prev.genre, bpm: common.bpm ? String(Math.round(common.bpm)) : prev.bpm, song_key: common.key || prev.song_key }));
      if (common.picture && common.picture.length > 0) {
        const pic = common.picture[0];
        const dataArray = pic.data instanceof Uint8Array ? pic.data : new Uint8Array(pic.data as any);
        let ext = 'jpg'; if (pic.format.includes('png')) ext = 'png'; else if (pic.format.includes('webp')) ext = 'webp';
        const blob = new Blob([dataArray as any], { type: pic.format });
        setCoverFile(new File([blob], `cover-${Date.now()}.${ext}`, { type: pic.format }));
      }
    } catch (err) { console.warn("Impossible de lire les tags ID3", err); }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!user || !audioFile || !uploadForm.title || !uploadForm.artist) return alert("Champs obligatoires manquants.");
    setUploading(true);
    try {
      const audioExt = audioFile.name.split('.').pop();
      const audioName = `${user.id}/${Date.now()}-audio.${audioExt}`;
      const { error: audioError } = await supabase.storage.from(AUDIO_BUCKET).upload(audioName, audioFile);
      if (audioError) throw audioError;
      const { data: audioUrlData } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(audioName);

      let coverUrl = null;
      if (coverFile) {
        const coverExt = coverFile.name.split('.').pop() || 'jpg';
        const coverName = `${user.id}/${Date.now()}-cover.${coverExt}`;
        const { error: coverError } = await supabase.storage.from(AUDIO_BUCKET).upload(coverName, coverFile);
        if (!coverError) { const { data: coverUrlData } = supabase.storage.from(AUDIO_BUCKET).getPublicUrl(coverName); coverUrl = coverUrlData.publicUrl; }
      }

      const { data, error: dbError } = await supabase.from('tracks').insert({
        user_id: user.id, title: uploadForm.title, artist: uploadForm.artist, genre: uploadForm.genre || 'Inconnu', bpm: Number(uploadForm.bpm) || 0, song_key: uploadForm.song_key || null, audio_url: audioUrlData.publicUrl, cover_url: coverUrl, purchase_url: uploadForm.purchase_url || null, embed_code: uploadForm.embed_code || null, player_bg_color: uploadForm.player_bg_color, player_bg_image_url: uploadForm.player_bg_image_url || null, is_downloadable: uploadForm.is_downloadable, in_radio: true, is_jingle: false, peaks: [], duration: 0, likes_count: 0, downloads: 0
      }).select().single();

      if (dbError) throw dbError;
      if (data) setMyTracks([data, ...myTracks]);
      setShowUploadModal(false); setUploadForm({ title: '', artist: '', genre: '', bpm: '', song_key: '', purchase_url: '', embed_code: '', player_bg_color: '#000000', player_bg_image_url: '', is_downloadable: true }); setAudioFile(null); setCoverFile(null);
      alert(t('settingsPage.songUploaded'));
    } catch (err: any) { alert(t('settingsPage.errorPrefix') + err.message); } finally { setUploading(false); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault(); if (!user) return; setSaving(true); setMessage('');
    const { error } = await supabase.from('profiles').update({
      username: form.username, bio: form.bio, hero_tagline: form.hero_tagline, hero_title: form.hero_title, hero_description: form.hero_description, theme_color: form.theme_color, avatar_url: form.avatar_url, background_video_url: form.background_video_url, background_image_url: form.background_image_url, background_video_url_secondary: form.background_video_url_secondary, instagram_url: form.instagram_url, spotify_url: form.spotify_url, soundcloud_url: form.soundcloud_url, tiktok_url: form.tiktok_url, youtube_url: form.youtube_url, beatport_url: form.beatport_url, x_url: form.x_url, facebook_url: form.facebook_url, booking_email: form.booking_email, parcours_images: form.parcours_images, settings: { ...settings, font_family: form.font_family }
    }).eq('id', user.id);
    if (error) setMessage(t('settingsPage.errorPrefix') + error.message); else setMessage(t('settingsPage.profileUpdated'));
    setSaving(false);
  };

  const handleSaveLink = async () => {
    if (!user || !linkForm.title || (!linkForm.audio_url && !linkForm.embed_code && !linkForm.purchase_url)) return alert(t('settingsPage.missingFields'));
    setSaving(true);
    try {
      let finalAudioUrl = ''; let finalPurchaseUrl = linkForm.purchase_url;
      if (linkForm.audio_url) { if (linkForm.audio_url.endsWith('.mp3') || linkForm.audio_url.includes('catbox') || linkForm.audio_url.includes('.wav')) finalAudioUrl = linkForm.audio_url; else finalPurchaseUrl = linkForm.audio_url; }
      if (!finalAudioUrl && finalPurchaseUrl) { if (finalPurchaseUrl.endsWith('.mp3') || finalPurchaseUrl.includes('catbox')) { finalAudioUrl = finalPurchaseUrl; finalPurchaseUrl = ''; } }
      const { data, error } = await supabase.from('tracks').insert({ user_id: user.id, title: linkForm.title, artist: linkForm.artist || form.username || 'Artiste', genre: linkForm.genre || 'Inconnu', purchase_url: finalPurchaseUrl || null, cover_url: linkForm.cover_url || null, embed_code: linkForm.embed_code || null, audio_url: finalAudioUrl, in_radio: true, is_jingle: false, peaks: [], likes_count: 0, downloads: 0 }).select().single();
      if (error) throw error;
      if (data) { setMyTracks([data, ...myTracks]); setShowLinkForm(false); setLinkForm({ title: '', artist: '', genre: '', purchase_url: '', cover_url: '', embed_code: '', audio_url: '' }); }
    } catch (err: any) { alert(t('settingsPage.errorPrefix') + err.message); } finally { setSaving(false); }
  };

  const handleDeleteTrack = async (trackId: string) => {
    if (!window.confirm(t('settingsPage.confirmDeleteTrack'))) return;
    await supabase.from('tracks').delete().eq('id', trackId);
    setMyTracks(myTracks.filter(t => t.id !== trackId));
  };

  const startEditingTrack = (track: any) => {
    setEditingTrackId(track.id);
    setEditTrackForm({ 
      title: track.title, genre: track.genre || '', bpm: track.bpm || 0, purchase_url: track.purchase_url || '', embed_code: track.embed_code || '', player_bg_color: track.player_bg_color || '#000000', player_bg_image_url: track.player_bg_image_url || '', is_downloadable: track.is_downloadable !== false
    });
  };

  const handleSaveTrackEdit = async (trackId: string) => {
    const { error } = await supabase.from('tracks').update({
      title: editTrackForm.title, genre: editTrackForm.genre, bpm: Number(editTrackForm.bpm), purchase_url: editTrackForm.purchase_url, embed_code: editTrackForm.embed_code, player_bg_color: editTrackForm.player_bg_color, player_bg_image_url: editTrackForm.player_bg_image_url, is_downloadable: editTrackForm.is_downloadable
    }).eq('id', trackId);
    if (!error) { setMyTracks(myTracks.map(t => t.id === trackId ? { ...t, ...editTrackForm } : t)); setEditingTrackId(null); } else { alert("Erreur : " + error.message); }
  };

  const submitDjVerification = async () => {
    if (!user) return;
    if (!djVerif.club_name.trim() && !djVerif.sound_system.trim()) {
      setDjMessage('Renseigne au moins ton club ou ta sonorisation.');
      return;
    }
    setDjSubmitting(true);
    setDjMessage('');
    const { error } = await supabase.from('profiles').update({
      dj_club_name: djVerif.club_name.trim(),
      dj_sound_system: djVerif.sound_system.trim(),
      dj_city: djVerif.city.trim(),
      dj_verification_status: 'pending'
    }).eq('id', user.id);
    setDjSubmitting(false);
    if (error) { setDjMessage('Erreur : ' + error.message); return; }
    setDjVerif(prev => ({ ...prev, status: 'pending' }));
    setDjMessage('Demande envoyée ! Un admin va vérifier ton profil.');
  };

  if (loading) return <div style={{ padding: 40, color: colors.textMain, textAlign: 'center', background: colors.bg, minHeight: '100vh' }}>Chargement...</div>;

  if (false) { // ✅ paywall désactivé : les non-Premium accèdent aux réglages de base
    return (
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '60px 20px', color: colors.textMain, fontFamily: 'Inter, sans-serif', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, background: colors.bg, minHeight: '100vh' }}>
        {/* 🎧 DJ Vérifié — accessible sans Premium */}
        <div style={{ width: '100%', maxWidth: 600, background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 20, padding: 28, textAlign: 'left', boxShadow: '0 10px 30px rgba(0,0,0,0.08)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <span style={{ fontSize: 24 }}>🎧</span>
            <h2 style={{ fontSize: 20, fontWeight: 900, color: colors.textMain, margin: 0 }}>DJ Vérifié</h2>
            {djVerif.status === 'approved' && <span style={{ fontSize: 10, fontWeight: 900, color: '#000', background: '#94c748', padding: '3px 10px', borderRadius: 20 }}>✓ VÉRIFIÉ</span>}
          </div>
          <p style={{ fontSize: 13, color: colors.textMuted, margin: '0 0 18px 0', lineHeight: 1.5 }}>Déclare ton club ou ta sonorisation pour accéder aux téléchargements du record pool. Réservé aux DJs professionnels.</p>
          {djVerif.status === 'none' || djVerif.status === 'rejected' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {djVerif.status === 'rejected' && <div style={{ fontSize: 12, color: '#ff5c7a', fontWeight: 700 }}>⚠️ Ta demande a été refusée. Corrige et renvoie.</div>}
              <input value={djVerif.club_name} onChange={(e) => setDjVerif(prev => ({ ...prev, club_name: e.target.value }))} placeholder="Nom du club / structure" style={{ padding: '12px 14px', background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain, fontSize: 14, outline: 'none' }} />
              <input value={djVerif.sound_system} onChange={(e) => setDjVerif(prev => ({ ...prev, sound_system: e.target.value }))} placeholder="Sonorisation (ex : 2x CDJ-3000, Xone:96…)" style={{ padding: '12px 14px', background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain, fontSize: 14, outline: 'none' }} />
              <input value={djVerif.city} onChange={(e) => setDjVerif(prev => ({ ...prev, city: e.target.value }))} placeholder="Ville" style={{ padding: '12px 14px', background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain, fontSize: 14, outline: 'none' }} />
              <button onClick={submitDjVerification} disabled={djSubmitting} style={{ padding: '12px 20px', background: '#94c748', color: '#000', border: 'none', borderRadius: 10, fontWeight: 800, fontSize: 14, cursor: 'pointer', marginTop: 4 }}>{djSubmitting ? 'Envoi…' : 'Demander la vérification'}</button>
              {djMessage && <div style={{ fontSize: 12, color: colors.textMuted, fontWeight: 600 }}>{djMessage}</div>}
            </div>
          ) : djVerif.status === 'pending' ? (
            <div style={{ fontSize: 13, color: '#fbbf24', fontWeight: 700, padding: 14, background: 'rgba(251,191,36,0.1)', borderRadius: 10 }}>⏳ Demande en cours de vérification par un admin…</div>
          ) : (
            <div style={{ fontSize: 13, color: '#94c748', fontWeight: 700, padding: 14, background: 'rgba(148,199,72,0.1)', borderRadius: 10 }}>✓ Profil vérifié — tu as accès aux téléchargements.</div>
          )}
        </div>

        <div style={{ background: isDark ? 'linear-gradient(145deg, rgba(13, 22, 33, 0.95), rgba(6, 13, 20, 0.95))' : 'linear-gradient(145deg, #ffffff, #f0f0f0)', border: '1px solid rgba(255, 255, 255, 0.3)', borderRadius: 24, padding: '50px 40px', textAlign: 'center', maxWidth: 600, boxShadow: isDark ? '0 20px 50px rgba(0,0,0,0.5), 0 0 40px rgba(255,255,255,0.1)' : '0 10px 30px rgba(0,0,0,0.05)' }}>
          <div style={{ fontSize: 50, marginBottom: 20 }}>✨</div>
          <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 16 }}>{t('settings.premium_title')}</h1>
          <p style={{ color: colors.textMuted, fontSize: 16, lineHeight: 1.6, marginBottom: 30 }}>{t('settingsPage.premiumDesc')}</p>
          <div style={{ background: 'rgba(255, 255, 255, 0.1)', border: '1px solid rgba(255, 255, 255, 0.3)', borderRadius: 12, padding: '16px', marginBottom: 24 }}>
            <div style={{ fontSize: 26, fontWeight: 900, color: '#ffffff', marginBottom: 4 }}>9,99 € / mois</div>
            <div style={{ fontSize: 14, color: colors.textMain, fontWeight: 600 }}>Abonnement mensuel ELEKTRAQ Premium</div>
          </div>
          <div style={{ background: '#fff', borderRadius: 8, padding: '10px', display: 'inline-block', minWidth: '250px' }}><PayPalButton /></div>
        </div>
      </div>
    );
  }

  const indexOfLastTrack = currentPage * tracksPerPage;
  const indexOfFirstTrack = indexOfLastTrack - tracksPerPage;
  const currentTracks = myTracks.slice(indexOfFirstTrack, indexOfLastTrack);
  const totalPages = Math.ceil(myTracks.length / tracksPerPage);

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '40px 20px', color: colors.textMain, fontFamily: 'Inter, sans-serif', background: colors.bg, minHeight: '100vh', transition: 'background 0.3s ease', position: 'relative' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            Espace Artiste <span style={{ fontSize: 12, background: form.theme_color, color: '#000', padding: '4px 8px', borderRadius: 4 }}>{isPremium ? 'PREMIUM' : 'GRATUIT'}</span>
          </h1>
          <p style={{ color: colors.textMuted, marginTop: 10, margin: '10px 0 0 0' }}>{t('settingsPage.subtitle')}</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button onClick={() => setShowGuideModal(true)} style={{ padding: '10px 20px', background: 'transparent', color: form.theme_color, border: `1px solid ${form.theme_color}`, borderRadius: 8, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> Guide
          </button>
          {form.username && (
            <Link to={isPremium ? `/premium/${form.username}` : `/profil/${user.id}`} target="_blank" style={{ padding: '10px 20px', background: form.theme_color, color: '#000', borderRadius: 8, fontWeight: 700, textDecoration: 'none' }}>Voir ma page ↗</Link>
          )}
        </div>
      </div>

      {!isPremium && (
        <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 14, padding: 20, marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 900, color: colors.textMain, margin: '0 0 6px 0' }}>🎧 DJ Vérifié</h2>
          <p style={{ fontSize: 13, color: colors.textMuted, margin: '0 0 14px 0' }}>Déclare ton club ou ta sonorisation pour accéder aux téléchargements.</p>
          {djVerif.status === 'none' || djVerif.status === 'rejected' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input value={djVerif.club_name} onChange={(e) => setDjVerif(prev => ({ ...prev, club_name: e.target.value }))} placeholder="Nom du club / structure" style={{ padding: '11px 14px', background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain, fontSize: 14, outline: 'none' }} />
              <input value={djVerif.sound_system} onChange={(e) => setDjVerif(prev => ({ ...prev, sound_system: e.target.value }))} placeholder="Sonorisation (ex : 2x CDJ-3000…)" style={{ padding: '11px 14px', background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain, fontSize: 14, outline: 'none' }} />
              <input value={djVerif.city} onChange={(e) => setDjVerif(prev => ({ ...prev, city: e.target.value }))} placeholder="Ville" style={{ padding: '11px 14px', background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 10, color: colors.textMain, fontSize: 14, outline: 'none' }} />
              <button onClick={submitDjVerification} disabled={djSubmitting} style={{ padding: '11px 20px', background: '#94c748', color: '#000', border: 'none', borderRadius: 10, fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>{djSubmitting ? 'Envoi…' : 'Demander la vérification'}</button>
              {djMessage && <div style={{ fontSize: 12, color: colors.textMuted }}>{djMessage}</div>}
            </div>
          ) : djVerif.status === 'pending' ? (
            <div style={{ fontSize: 13, color: '#fbbf24', fontWeight: 700 }}>⏳ Demande en cours de vérification…</div>
          ) : (
            <div style={{ fontSize: 13, color: '#94c748', fontWeight: 700 }}>✓ Profil vérifié — accès aux téléchargements.</div>
          )}
          <div style={{ marginTop: 16, padding: 14, background: `${form.theme_color}10`, border: `1px solid ${form.theme_color}30`, borderRadius: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: colors.textMain }}>✨ Passe Premium pour débloquer ta radio, le mastering et plus.</div>
          </div>
        </div>
      )}

      {isPremium && (<>
      {/* ✅ PANEL DE CONTRÔLE — accès rapides : radio / page DJ / outils */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 24 }}>
        <Link to="/radio-manager" style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 14, padding: 20, textDecoration: 'none', color: colors.textMain, transition: 'transform 0.2s, border-color 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = '#94c748'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = colors.border; }}>
          <div style={{ fontSize: 28, lineHeight: 1 }}>📻</div>
          <div style={{ fontWeight: 800, fontSize: 16, marginTop: 10 }}>Ma Radio</div>
          <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 4 }}>Titres, jingles, programme, direct</div>
        </Link>
        {form.username && (
          <Link to={`/premium/${form.username}`} target="_blank" style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 14, padding: 20, textDecoration: 'none', color: colors.textMain, transition: 'transform 0.2s, border-color 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = '#94c748'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = colors.border; }}>
            <div style={{ fontSize: 28, lineHeight: 1 }}>🎤</div>
            <div style={{ fontWeight: 800, fontSize: 16, marginTop: 10 }}>Ma Page DJ</div>
            <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 4 }}>Ta vitrine publique</div>
          </Link>
        )}
        <Link to="/tools" style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 14, padding: 20, textDecoration: 'none', color: colors.textMain, transition: 'transform 0.2s, border-color 0.2s' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.borderColor = '#94c748'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = colors.border; }}>
          <div style={{ fontSize: 28, lineHeight: 1 }}>🎛️</div>
          <div style={{ fontWeight: 800, fontSize: 16, marginTop: 10 }}>Outils DJ</div>
          <div style={{ fontSize: 13, color: colors.textMuted, marginTop: 4 }}>Mastering & production</div>
        </Link>
      </div>

      <div style={{ position: 'sticky', top: 0, zIndex: 100, background: colors.bg, padding: '12px 0', display: 'flex', gap: 10, overflowX: 'auto', borderBottom: `1px solid ${colors.border}`, marginBottom: 24, scrollbarWidth: 'none' }}>
        <a href="#dashboard" style={{ padding: '8px 16px', background: colors.inputBg, borderRadius: 20, textDecoration: 'none', color: colors.textMain, fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>📊 Dashboard</a>
        <a href="#modules" style={{ padding: '8px 16px', background: colors.inputBg, borderRadius: 20, textDecoration: 'none', color: colors.textMain, fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>🎛️ Modules</a>
        <a href="#musique" style={{ padding: '8px 16px', background: colors.inputBg, borderRadius: 20, textDecoration: 'none', color: colors.textMain, fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>🎵 Musique</a>
        <a href="#galerie" style={{ padding: '8px 16px', background: colors.inputBg, borderRadius: 20, textDecoration: 'none', color: colors.textMain, fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>📸 Galerie</a>
        <a href="#parametres" style={{ padding: '8px 16px', background: colors.inputBg, borderRadius: 20, textDecoration: 'none', color: colors.textMain, fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>⚙️ {t('settingsPage.settings')}</a>
      </div>

      {message && <div style={{ padding: 16, background: 'rgba(255,255,255,0.1)', border: '1px solid #ffffff', borderRadius: 8, marginBottom: 24, color: '#ffffff' }}>{message}</div>}

      <div id="dashboard" style={{ marginBottom: 32, scrollMarginTop: 80 }}>
        <PremiumStats profile={{ id: user?.id, theme_color: form.theme_color }} tracks={myTracks} embedded />
      </div>

      {/* ✅ CARTE DE REDIRECTION VERS LE RADIO MANAGER */}
      <div style={{ background: 'linear-gradient(135deg, rgba(176,176,176,0.1), rgba(176,176,176,0.1))', padding: 32, borderRadius: 16, border: '1px solid rgba(176,176,176,0.3)', marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
        <div>
          <h2 style={{ fontSize: 24, color: colors.textMain, margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: 10 }}>
            📻 Radio Manager
          </h2>
          <p style={{ color: colors.textMuted, fontSize: 14, margin: 0, maxWidth: 500 }}>
            {t('settingsPage.radioStudioDesc')}
          </p>
        </div>
        <Link to="/radio-manager" style={{ background: 'linear-gradient(135deg, #b0b0b0, #b0b0b0)', color: '#fff', padding: '14px 28px', borderRadius: 30, fontWeight: 800, fontSize: 15, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 8px 20px rgba(176,176,176,0.4)', transition: 'transform 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'} onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}>
          {t('settingsPage.accessRadioStudio')}
        </Link>
      </div>

      {/* SECTION SHORTS */}
      <div id="shorts" style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}`, marginBottom: 24, scrollMarginTop: 80 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ fontSize: 18, color: colors.textMain, margin: 0 }}>{t('settings.my_shorts', { count: myShorts.length })}</h2>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => setShowShortLinkInput(!showShortLinkInput)} style={{ background: 'transparent', color: '#ffffff', border: '1px solid #ffffff', padding: '8px 16px', borderRadius: 6, fontWeight: 800, cursor: 'pointer' }}>{showShortLinkInput ? 'Annuler' : '+ Importer via un lien'}</button>
            <label style={{ background: colors.primaryBg, color: colors.primaryText, padding: '8px 16px', borderRadius: 6, fontWeight: 800, cursor: uploadingShort ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
              {uploadingShort ? 'Upload...' : '+ Uploader un MP4'}
              <input type="file" accept="video/mp4,video/webm" onChange={handleShortUpload} disabled={uploadingShort} style={{ display: 'none' }} />
            </label>
          </div>
        </div>
        {showShortLinkInput && (
          <div style={{ background: colors.inputBg, padding: 16, borderRadius: 8, border: `1px solid ${colors.borderLight}`, marginBottom: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input type="url" placeholder="Colle le lien (YouTube Shorts, TikTok, .mp4...)" value={shortLinkInput} onChange={e => setShortLinkInput(e.target.value)} style={{ flex: 1, minWidth: 200, padding: 10, background: colors.panelBg, border: `1px solid ${colors.border}`, color: colors.textMain, borderRadius: 6 }} />
            <button onClick={handleAddShortByLink} style={{ padding: '10px 20px', background: '#ffffff', color: '#000', border: 'none', borderRadius: 6, fontWeight: 'bold', cursor: 'pointer' }}>Ajouter</button>
          </div>
        )}
        {myShorts.length === 0 ? (
          <p style={{ color: colors.textMuted, fontSize: 14 }}>{t('settings.no_videos')}</p>
        ) : (
          <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 10 }}>
            {myShorts.map(short => (
              <div key={short.id} style={{ position: 'relative', width: 120, height: 213, borderRadius: 8, overflow: 'hidden', border: `1px solid ${colors.borderLight}`, flexShrink: 0, background: '#000' }}>
                {short.video_url.match(/\.(mp4|webm)$/i) ? (
                  <video src={short.video_url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <iframe src={getEmbedUrl(short.video_url)} style={{ width: '100%', height: '100%', border: 'none' }} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" allowFullScreen />
                )}
                <button onClick={() => handleDeleteShort(short.id)} style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(255,0,0,0.8)', color: '#fff', border: 'none', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10 }}>X</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION MODULES */}
      <div id="modules" style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}`, marginBottom: 24, scrollMarginTop: 80 }}>
        <h2 style={{ fontSize: 18, color: colors.textMain, margin: '0 0 20px 0' }}>🎛️ Modules de la page Premium</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Titre "Bio"</label>
              <input type="text" value={settings.duo_title} onChange={(e) => setSettings({...settings, duo_title: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Titre "Parcours"</label>
              <input type="text" value={settings.prestations_title} onChange={(e) => setSettings({...settings, prestations_title: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
            <div style={{ flex: 1, minWidth: 200 }}>
              <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Titre "Releases"</label>
              <input type="text" value={settings.releases_title} onChange={(e) => setSettings({...settings, releases_title: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
          </div>
          <div style={{ marginTop: 12, padding: 16, background: colors.inputBg, borderRadius: 8, border: `1px solid ${colors.border}`, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ fontSize: 14, color: colors.textMain, margin: 0 }}>Contenu du Parcours</h3>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Titre principal</label>
              <input type="text" value={settings.parcours_title || ''} onChange={(e) => setSettings({...settings, parcours_title: e.target.value})} style={{ width: '100%', padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Sous-titre (en gras)</label>
              <input type="text" value={settings.parcours_subtitle || ''} onChange={(e) => setSettings({...settings, parcours_subtitle: e.target.value})} style={{ width: '100%', padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Description</label>
              <textarea value={settings.parcours_description || ''} onChange={(e) => setSettings({...settings, parcours_description: e.target.value})} rows={4} style={{ width: '100%', padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain, resize: 'vertical' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Titre de la carte (Haut)</label>
              <input type="text" value={settings.parcours_card_tag || ''} onChange={(e) => setSettings({...settings, parcours_card_tag: e.target.value})} style={{ width: '100%', padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Titre de la carte (Gros)</label>
              <input type="text" value={settings.parcours_card_title || ''} onChange={(e) => setSettings({...settings, parcours_card_title: e.target.value})} style={{ width: '100%', padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Afficher / Masquer les sections :</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
              {[
                { key: 'show_duo', label: 'Section Bio' },
                { key: 'show_prestations', label: 'Section Prestations' },
                { key: 'show_releases', label: t('settingsPage.sectionReleases') },
                { key: 'show_sidebar_top', label: 'Sidebar : Top Tracks' },
                { key: 'show_sidebar_dates', label: 'Sidebar : Prochaines Dates' },
              ].map((item) => (
                <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 14, background: colors.inputBg, padding: 12, borderRadius: 8, border: `1px solid ${colors.border}` }}>
                  <input type="checkbox" checked={(settings as any)[item.key]} onChange={(e) => setSettings({ ...settings, [item.key]: e.target.checked })} style={{ width: 18, height: 18, accentColor: '#ffffff', cursor: 'pointer' }} />
                  {item.label}
                </label>
              ))}
            </div>
          </div>
          <div style={{ marginTop: 24, paddingTop: 24, borderTop: `1px solid ${colors.border}` }}>
            <h3 style={{ fontSize: 16, color: colors.textMain, marginBottom: 16 }}>Contenu des Prestations (Liste)</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {settings.prestations.map((presta, index) => (
                <div key={index} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', background: colors.inputBg, padding: 16, borderRadius: 8, border: `1px solid ${colors.border}` }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <label style={{ display: 'block', fontSize: 11, color: colors.textMuted, marginBottom: 4 }}>Titre de la carte {index + 1}</label>
                    <input type="text" value={presta.title} onChange={(e) => { const newPrestations = [...settings.prestations]; newPrestations[index].title = e.target.value; setSettings({...settings, prestations: newPrestations}); }} style={{ width: '100%', padding: 8, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, borderRadius: 6, color: colors.textMain }} />
                  </div>
                  <div style={{ flex: 2, minWidth: 200 }}>
                    <label style={{ display: 'block', fontSize: 11, color: colors.textMuted, marginBottom: 4 }}>Description</label>
                    <input type="text" value={presta.desc} onChange={(e) => { const newPrestations = [...settings.prestations]; newPrestations[index].desc = e.target.value; setSettings({...settings, prestations: newPrestations}); }} style={{ width: '100%', padding: 8, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, borderRadius: 6, color: colors.textMain }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION MA MUSIQUE */}
      <div id="musique" style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}`, marginBottom: 24, scrollMarginTop: 80 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ fontSize: 18, color: colors.textMain, margin: 0 }}>Ma Musique ({myTracks.length})</h2>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => setShowLinkForm(!showLinkForm)} style={{ background: 'transparent', color: '#ffffff', border: '1px solid #ffffff', padding: '8px 16px', borderRadius: 6, fontWeight: 800, cursor: 'pointer' }}>{showLinkForm ? 'Annuler' : '+ Ajouter via un lien'}</button>
            <button onClick={() => setShowUploadModal(true)} style={{ background: colors.primaryBg, color: colors.primaryText, padding: '8px 16px', borderRadius: 6, fontWeight: 800, border: 'none', cursor: 'pointer' }}>+ Uploader un MP3</button>
          </div>
        </div>
        {showLinkForm && (
          <div style={{ background: colors.inputBg, padding: 20, borderRadius: 8, border: `1px solid ${colors.borderLight}`, marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ margin: 0, fontSize: 14, color: colors.textMain }}>Ajouter une sortie (Lien audio ou Embed)</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              <input type="text" placeholder="Titre du son *" value={linkForm.title} onChange={e => setLinkForm({...linkForm, title: e.target.value})} style={{ flex: 2, padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4 }} />
              <input type="text" placeholder="Artiste" value={linkForm.artist} onChange={e => setLinkForm({...linkForm, artist: e.target.value})} style={{ flex: 1, padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4 }} />
              <input type="text" placeholder="Genre (ex: Techno)" value={linkForm.genre} onChange={e => setLinkForm({...linkForm, genre: e.target.value})} style={{ flex: 1, padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4 }} />
            </div>
            <input type="url" placeholder="Lien direct MP3 (ex: Catbox, Dropbox) — Optionnel" value={linkForm.audio_url} onChange={e => setLinkForm({...linkForm, audio_url: e.target.value})} style={{ padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4 }} />
            <input type="url" placeholder="Lien d'achat / Beatport (Optionnel)" value={linkForm.purchase_url} onChange={e => setLinkForm({...linkForm, purchase_url: e.target.value})} style={{ padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4 }} />
            <input type="url" placeholder="Lien de l'image de la cover (optionnel)" value={linkForm.cover_url} onChange={e => setLinkForm({...linkForm, cover_url: e.target.value})} style={{ padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4 }} />
            <textarea placeholder={t('settingsPage.embedPlaceholder')} value={linkForm.embed_code} onChange={e => setLinkForm({...linkForm, embed_code: e.target.value})} rows={3} style={{ padding: 10, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4, fontFamily: 'monospace', fontSize: 11 }} />
            <button onClick={handleSaveLink} disabled={saving} style={{ padding: '10px', background: '#ffffff', color: '#000', border: 'none', borderRadius: 4, fontWeight: 'bold', cursor: saving ? 'wait' : 'pointer' }}>{saving ? 'Enregistrement...' : 'Ajouter ce son'}</button>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {myTracks.length === 0 ? (
            <p style={{ color: colors.textMuted, fontSize: 14 }}>Aucun son pour le moment.</p>
          ) : (
            currentTracks.map(track => (
              <div key={track.id} style={{ display: 'flex', flexDirection: 'column', gap: 12, background: colors.inputBg, padding: '12px 16px', borderRadius: 8, border: `1px solid ${colors.border}` }}>
                {editingTrackId === track.id ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <input type="text" value={editTrackForm.title} onChange={e => setEditTrackForm({...editTrackForm, title: e.target.value})} style={{ flex: 1, padding: 8, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4, minWidth: 150 }} placeholder="Titre" />
                      <input type="text" value={editTrackForm.genre} onChange={e => setEditTrackForm({...editTrackForm, genre: e.target.value})} style={{ width: 120, padding: 8, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4 }} placeholder="Genre" />
                      <input type="number" value={editTrackForm.bpm} onChange={e => setEditTrackForm({...editTrackForm, bpm: Number(e.target.value)})} style={{ width: 80, padding: 8, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4 }} placeholder="BPM" />
                    </div>
                    <input type="url" value={editTrackForm.purchase_url} onChange={e => setEditTrackForm({...editTrackForm, purchase_url: e.target.value})} style={{ width: '100%', padding: 8, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4 }} placeholder="Lien d'achat" />
                    <textarea value={editTrackForm.embed_code} onChange={e => setEditTrackForm({...editTrackForm, embed_code: e.target.value})} rows={2} style={{ width: '100%', padding: 8, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4, fontFamily: 'monospace', fontSize: 11 }} placeholder="Code iframe (Beatport, Audio.com...)" />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, padding: '8px 12px', background: colors.panelBg, borderRadius: 6, border: `1px solid ${colors.borderLight}` }}>
                      <input type="checkbox" id={`dl-${track.id}`} checked={editTrackForm.is_downloadable} onChange={(e) => setEditTrackForm({...editTrackForm, is_downloadable: e.target.checked})} style={{ width: 16, height: 16, accentColor: form.theme_color, cursor: 'pointer' }} />
                      <label htmlFor={`dl-${track.id}`} style={{ fontSize: 12, color: colors.textMain, cursor: 'pointer', fontWeight: 600 }}>{t('settingsPage.allowDownload')}</label>
                    </div>
                    <div style={{ padding: 12, background: colors.panelBg, borderRadius: 8, border: `1px dashed ${colors.borderLight}`, marginTop: 4 }}>
                      <p style={{ margin: '0 0 10px 0', fontSize: 12, color: colors.textLight, fontWeight: 'bold' }}>Personnalisation visuelle du Player (Optionnel)</p>
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <label style={{ fontSize: 12, color: colors.textMuted }}>Couleur :</label>
                          <input type="color" value={editTrackForm.player_bg_color} onChange={e => setEditTrackForm({...editTrackForm, player_bg_color: e.target.value})} style={{ width: 30, height: 30, padding: 0, background: 'transparent', border: 'none', cursor: 'pointer' }} />
                        </div>
                        <div style={{ flex: 1, display: 'flex', gap: 8, minWidth: 200, alignItems: 'center' }}>
                          <input type="url" placeholder="URL d'une image de fond (https://...)" value={editTrackForm.player_bg_image_url} onChange={e => setEditTrackForm({...editTrackForm, player_bg_image_url: e.target.value})} style={{ flex: 1, padding: 8, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4, fontSize: 12 }} />
                          <label style={{ background: uploadingPlayerBg ? colors.borderLight : '#ffffff', color: '#000', padding: '8px 12px', borderRadius: 4, cursor: uploadingPlayerBg ? 'wait' : 'pointer', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}>
                            {uploadingPlayerBg ? 'Upload...' : '📁 Choisir'}
                            <input type="file" accept="image/*" onChange={(e) => handlePlayerBgUpload(e, 'edit')} disabled={uploadingPlayerBg} style={{ display: 'none' }} />
                          </label>
                        </div>
                      </div>
                      {editTrackForm.player_bg_image_url && (
                        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img src={editTrackForm.player_bg_image_url} alt={t('settingsPage.preview')} style={{ width: 60, height: 40, borderRadius: 4, objectFit: 'cover', border: `1px solid ${colors.border}` }} />
                          <span style={{ fontSize: 11, color: '#ffffff' }}>Image de fond chargée ✓</span>
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                      <button onClick={() => handleSaveTrackEdit(track.id)} style={{ background: form.theme_color, color: '#000', border: 'none', padding: '8px 12px', borderRadius: 4, cursor: 'pointer', fontWeight: 'bold' }}>Enregistrer</button>
                      <button onClick={() => setEditingTrackId(null)} style={{ background: 'transparent', color: colors.textMuted, border: `1px solid ${colors.border}`, padding: '8px 12px', borderRadius: 4, cursor: 'pointer' }}>Annuler</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 40, height: 40, background: track.is_jingle ? '#b0b0b0' : (track.cover_url ? `url(${track.cover_url}) center/cover` : colors.border), borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 18 }}>
                        {track.is_jingle ? '🎙️' : ''}
                      </div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 'bold', color: colors.textMain, display: 'flex', alignItems: 'center', gap: 8 }}>
                          {track.title}
                          {track.player_bg_image_url && <span style={{ fontSize: 9, background: 'rgba(255,255,255,0.2)', color: '#ffffff', padding: '2px 6px', borderRadius: 4 }}>FOND PERSO</span>}
                          {track.is_jingle && <span style={{ fontSize: 9, background: 'rgba(176,176,176,0.2)', color: '#b0b0b0', padding: '2px 6px', borderRadius: 4 }}>JINGLE</span>}
                          {track.is_downloadable === false ? <span style={{ fontSize: 9, background: 'rgba(176,176,176,0.15)', color: '#b0b0b0', padding: '2px 6px', borderRadius: 4 }}>SANS DL</span> : <span style={{ fontSize: 9, background: 'rgba(176,176,176,0.15)', color: '#b0b0b0', padding: '2px 6px', borderRadius: 4 }}>TÉLÉCHARGEABLE</span>}
                          {track.purchase_url && <span style={{ fontSize: 9, background: 'rgba(251,191,36,0.15)', color: '#b0b0b0', padding: '2px 6px', borderRadius: 4 }}>PAYANT</span>}
                          {track.status === 'pending' && <span style={{ fontSize: 9, background: 'rgba(245,158,11,0.15)', color: '#f59e0b', padding: '2px 6px', borderRadius: 4 }}>EN ATTENTE</span>}
                          {track.status === 'rejected' && <span style={{ fontSize: 9, background: 'rgba(239,68,68,0.15)', color: '#ef4444', padding: '2px 6px', borderRadius: 4 }}>REFUSÉ</span>}
                        </div>
                        <div style={{ fontSize: 12, color: colors.textMuted }}>{track.genre || 'Inconnu'} • {track.bpm || 0} BPM</div>
                        <div style={{ fontSize: 11, color: colors.textMuted, marginTop: 2, display: 'flex', gap: 10 }}>
                          <span>▶️ {track.plays || 0}</span>
                          <span>❤️ {track.likes_count || 0}</span>
                          <span>⬇️ {track.downloads || 0}</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => startEditingTrack(track)} style={{ background: 'transparent', color: form.theme_color, border: `1px solid ${form.theme_color}`, padding: '6px 12px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Modifier</button>
                      <button onClick={() => handleDeleteTrack(track.id)} style={{ background: 'transparent', color: '#b0b0b0', border: '1px solid #b0b0b0', padding: '6px 12px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>Suppr.</button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16, marginTop: 24, paddingTop: 16, borderTop: `1px solid ${colors.border}` }}>
            <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} style={{ padding: '8px 16px', background: currentPage === 1 ? colors.inputBg : colors.panelBg, border: `1px solid ${colors.border}`, color: currentPage === 1 ? colors.textMuted : colors.textMain, borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: currentPage === 1 ? 'not-allowed' : 'pointer' }}>← Précédent</button>
            <span style={{ fontSize: 12, fontWeight: 700, color: colors.textMuted }}>Page {currentPage} / {totalPages}</span>
            <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} style={{ padding: '8px 16px', background: currentPage === totalPages ? colors.inputBg : colors.panelBg, border: currentPage === totalPages ? `1px solid ${colors.border}` : `1px solid ${form.theme_color}`, color: currentPage === totalPages ? colors.textMuted : form.theme_color, borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: currentPage === totalPages ? 'not-allowed' : 'pointer' }}>Suivant →</button>
          </div>
        )}
      </div>

      <div style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}`, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, color: colors.textMain, margin: 0 }}>Affiches du Parcours ({form.parcours_images.length})</h2>
          <label style={{ background: colors.primaryBg, color: colors.primaryText, padding: '8px 16px', borderRadius: 6, fontWeight: 800, cursor: uploadingGallery ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            {uploadingGallery ? 'Upload...' : '+ Ajouter des affiches'}
            <input type="file" accept="image/*" multiple onChange={handleParcoursUpload} disabled={uploadingGallery} style={{ display: 'none' }} />
          </label>
        </div>
        {form.parcours_images.length === 0 ? (
          <p style={{ color: colors.textMuted, fontSize: 14 }}>Aucune affiche pour le moment.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 12 }}>
            {form.parcours_images.map((url, idx) => (
              <div key={idx} style={{ position: 'relative', aspectRatio: '3/4', borderRadius: 8, overflow: 'hidden', border: `1px solid ${colors.borderLight}` }}>
                <img src={url} alt={`Affiche ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button onClick={() => setForm(prev => ({ ...prev, parcours_images: prev.parcours_images.filter((_, i) => i !== idx) }))} style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(255,0,0,0.8)', color: '#fff', border: 'none', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>X</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div id="galerie" style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}`, marginBottom: 24, scrollMarginTop: 80 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, color: colors.textMain, margin: 0 }}>Ma Galerie Photos ({galleryImages.length})</h2>
          <label style={{ background: colors.primaryBg, color: colors.primaryText, padding: '8px 16px', borderRadius: 6, fontWeight: 800, cursor: uploadingGallery ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            {uploadingGallery ? 'Upload...' : '+ Ajouter des photos'}
            <input type="file" accept="image/*" multiple onChange={handleGalleryUpload} disabled={uploadingGallery} style={{ display: 'none' }} />
          </label>
        </div>
        {galleryImages.length === 0 ? (
          <p style={{ color: colors.textMuted, fontSize: 14 }}>Aucune photo pour le moment.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 12 }}>
            {galleryImages.map((img) => (
              <div key={img.id} style={{ position: 'relative', aspectRatio: '1', borderRadius: 8, overflow: 'hidden', border: `1px solid ${colors.borderLight}` }}>
                <img src={img.image_url} alt="Gallery" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button onClick={() => handleDeleteGalleryImage(img.id, img.image_url)} style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(255,0,0,0.8)', color: '#fff', border: 'none', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>X</button>
              </div>
            ))}
          </div>
        )}
      </div>

      </>)}

      <form id="parametres" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 24, scrollMarginTop: 80 }}>
        <div style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}` }}>
          <h2 style={{ fontSize: 18, marginBottom: 20, color: colors.textMain }}>{t('settings.identity')}</h2>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 13, color: colors.textLight }}>Pseudo (URL)</label>
              <input type="text" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
            {isPremium && (
            <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label style={{ fontSize: 13, color: colors.textLight }}>Couleur du site</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input type="color" value={form.theme_color} onChange={(e) => setForm({ ...form, theme_color: e.target.value })} style={{ width: 50, height: 40, padding: 0, background: 'transparent', border: 'none', cursor: 'pointer' }} />
                <input type="text" value={form.theme_color} onChange={(e) => setForm({ ...form, theme_color: e.target.value })} style={{ flex: 1, padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
              </div>
            </div>
            )}
          </div>
          {isPremium && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 20 }}>
            <label style={{ fontSize: 13, color: colors.textLight }}>{t('settings.typography')}</label>
            <select value={form.font_family} onChange={(e) => setForm({ ...form, font_family: e.target.value })} style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain, fontFamily: form.font_family }}>
              <option value="Inter, sans-serif">Inter (Moderne)</option>
              <option value="Montserrat, sans-serif">Montserrat (Élégant)</option>
              <option value="Poppins, sans-serif">Poppins (Arrondi)</option>
              <option value="Bebas Neue, sans-serif">Bebas Neue (Impact)</option>
              <option value="Orbitron, sans-serif">Orbitron (Futuriste)</option>
              <option value="Playfair Display, serif">Playfair Display (Luxe)</option>
              <option value="Syne, sans-serif">Syne (Avant-garde)</option>
              <option value="Space Grotesk, sans-serif">Space Grotesk (Techno)</option>
            </select>
          </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 20 }}>
            <label style={{ fontSize: 13, color: colors.textLight }}>Image de profil (Avatar)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {form.avatar_url && <img src={form.avatar_url} alt="Avatar" style={{ width: 50, height: 50, borderRadius: '50%', objectFit: 'cover', border: `2px solid ${colors.borderLight}` }} />}
              <input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} style={{ flex: 1, padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
          </div>
          {isPremium && (<>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 20 }}>
            <label style={{ fontSize: 13, color: colors.textLight }}>{t('settings.bg_video')}</label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input type="url" value={form.background_video_url} onChange={(e) => setForm({ ...form, background_video_url: e.target.value })} placeholder="URL de la vidéo (https://...)" style={{ flex: 1, minWidth: 200, padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
              <label style={{ background: uploadingVideo ? colors.borderLight : form.theme_color, color: '#000', padding: '12px 20px', borderRadius: 8, cursor: uploadingVideo ? 'wait' : 'pointer', fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 8 }}>
                {uploadingVideo ? 'Upload...' : '📁 Choisir un fichier'}
                <input type="file" accept="video/mp4,video/webm" onChange={handleVideoUpload} disabled={uploadingVideo} style={{ display: 'none' }} />
              </label>
            </div>
            {form.background_video_url && (
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                <video src={form.background_video_url} muted style={{ width: 80, height: 50, borderRadius: 4, objectFit: 'cover', border: `1px solid ${colors.borderLight}` }} />
                <span style={{ fontSize: 11, color: form.theme_color }}>Vidéo de fond chargée ✓</span>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 20 }}>
            <label style={{ fontSize: 13, color: colors.textLight }}>Image de fond (pages hors accueil)</label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input type="url" value={form.background_image_url} onChange={(e) => setForm({ ...form, background_image_url: e.target.value })} placeholder="URL de l'image (https://...)" style={{ flex: 1, minWidth: 200, padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
              <label style={{ background: uploadingBgImage ? colors.borderLight : form.theme_color, color: '#000', padding: '12px 20px', borderRadius: 8, cursor: uploadingBgImage ? 'wait' : 'pointer', fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 8 }}>
                {uploadingBgImage ? 'Upload...' : '📁 Choisir une image'}
                <input type="file" accept="image/*" onChange={handleBackgroundImageUpload} disabled={uploadingBgImage} style={{ display: 'none' }} />
              </label>
            </div>
            {form.background_image_url && (
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src={form.background_image_url} alt="Fond" style={{ width: 80, height: 50, borderRadius: 4, objectFit: 'cover', border: `1px solid ${colors.borderLight}` }} />
                <span style={{ fontSize: 11, color: form.theme_color }}>Image de fond chargée ✓</span>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 20 }}>
            <label style={{ fontSize: 13, color: colors.textLight }}>Vidéo de fond (pages hors accueil)</label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input type="url" value={form.background_video_url_secondary} onChange={(e) => setForm({ ...form, background_video_url_secondary: e.target.value })} placeholder="URL de la vidéo (https://...)" style={{ flex: 1, minWidth: 200, padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
              <label style={{ background: uploadingVideoSecondary ? colors.borderLight : form.theme_color, color: '#000', padding: '12px 20px', borderRadius: 8, cursor: uploadingVideoSecondary ? 'wait' : 'pointer', fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 8 }}>
                {uploadingVideoSecondary ? 'Upload...' : '📁 Choisir une vidéo'}
                <input type="file" accept="video/mp4,video/webm" onChange={handleVideoSecondaryUpload} disabled={uploadingVideoSecondary} style={{ display: 'none' }} />
              </label>
            </div>
            {form.background_video_url_secondary && (
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
                <video src={form.background_video_url_secondary} muted style={{ width: 80, height: 50, borderRadius: 4, objectFit: 'cover', border: `1px solid ${colors.borderLight}` }} />
                <span style={{ fontSize: 11, color: form.theme_color }}>Vidéo (hors accueil) chargée ✓</span>
              </div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 20 }}>
            <label style={{ fontSize: 13, color: colors.textLight }}>Couleur du voile vidéo</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="color" value={settings.video_overlay_color || '#94c748'} onChange={(e) => setSettings({ ...settings, video_overlay_color: e.target.value })} style={{ width: 50, height: 40, padding: 0, background: 'transparent', border: 'none', cursor: 'pointer' }} />
              <input type="text" value={settings.video_overlay_color || '#94c748'} onChange={(e) => setSettings({ ...settings, video_overlay_color: e.target.value })} style={{ flex: 1, padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 20 }}>
            <label style={{ fontSize: 13, color: colors.textLight }}>Intensité vidéo : {Math.round((settings.video_opacity ?? 0.6) * 100)}%</label>
            <input type="range" min="0" max="1" step="0.05" value={settings.video_opacity ?? 0.6} onChange={(e) => setSettings({ ...settings, video_opacity: parseFloat(e.target.value) })} style={{ width: '100%', accentColor: form.theme_color, cursor: 'pointer' }} />
          </div>
          </>)}
        </div>

        {isPremium && (
        <div style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}` }}>
          <h2 style={{ fontSize: 18, marginBottom: 20, color: colors.textMain, display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#1DB954"><path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.24 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/></svg>
            Intégration Spotify
          </h2>
          <p style={{ fontSize: 13, color: colors.textMuted, marginBottom: 16 }}>Ajoutez le lien de votre profil Spotify pour afficher un lecteur officiel directement sur votre page Premium.</p>
          <div>
            <label style={{ display: 'block', fontSize: 13, color: colors.textLight, marginBottom: 8 }}>Lien de votre artiste, album ou playlist Spotify</label>
            <input type="url" placeholder="https://open.spotify.com/artist/..." value={form.spotify_url} onChange={(e) => setForm({ ...form, spotify_url: e.target.value })} style={{ width: '100%', padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain, boxSizing: 'border-box' }} />
            <span style={{ fontSize: 11, color: colors.textMuted, marginTop: 8, display: 'block' }}>Exemple : https://open.spotify.com/artist/4zRPcTUuUYL9VLqBxDoE5S</span>
          </div>
        </div>
        )}

        {isPremium && (
        <div style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}` }}>
          <h2 style={{ fontSize: 18, marginBottom: 20, color: colors.textMain }}>{t('settings.banner')}</h2>
          <input type="text" value={form.hero_tagline} onChange={(e) => setForm({ ...form, hero_tagline: e.target.value })} placeholder="Badge" style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain, width: '100%', marginBottom: 20 }} />
          <input type="text" value={form.hero_title} onChange={(e) => setForm({ ...form, hero_title: e.target.value })} placeholder="Titre" style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain, width: '100%', marginBottom: 20 }} />
          <textarea value={form.hero_description} onChange={(e) => setForm({ ...form, hero_description: e.target.value })} rows={3} placeholder="Description" style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain, width: '100%' }} />
        </div>
        )}

        <div style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}` }}>
          <h2 style={{ fontSize: 18, marginBottom: 20, color: colors.textMain }}>Biographie</h2>
          <textarea value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={6} style={{ width: '100%', padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
        </div>

        <div style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}` }}>
          <h2 style={{ fontSize: 18, marginBottom: 20, color: colors.textMain }}>Booking</h2>
          <label style={{ fontSize: 13, color: colors.textLight, display: 'block', marginBottom: 8 }}>Adresse email pour le booking</label>
          <input type="email" placeholder="contact@mon-label.com" value={form.booking_email} onChange={(e) => setForm({ ...form, booking_email: e.target.value })} style={{ width: '100%', padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
        </div>

        <div style={{ background: colors.panelBg, padding: 24, borderRadius: 12, border: `1px solid ${colors.border}` }}>
          <h2 style={{ fontSize: 18, marginBottom: 20, color: colors.textMain }}>{t('settings.socials')}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <input type="url" placeholder="Instagram" value={form.instagram_url} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            <input type="url" placeholder="SoundCloud" value={form.soundcloud_url} onChange={(e) => setForm({ ...form, soundcloud_url: e.target.value })} style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            <input type="url" placeholder="TikTok" value={form.tiktok_url} onChange={(e) => setForm({ ...form, tiktok_url: e.target.value })} style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            <input type="url" placeholder="YouTube" value={form.youtube_url} onChange={(e) => setForm({ ...form, youtube_url: e.target.value })} style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            <input type="url" placeholder="Beatport" value={form.beatport_url} onChange={(e) => setForm({ ...form, beatport_url: e.target.value })} style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            <input type="url" placeholder="X (Twitter)" value={form.x_url} onChange={(e) => setForm({ ...form, x_url: e.target.value })} style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
            <input type="url" placeholder="Facebook" value={form.facebook_url} onChange={(e) => setForm({ ...form, facebook_url: e.target.value })} style={{ padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
          </div>
        </div>

        <button type="submit" disabled={saving} style={{ padding: '16px', background: form.theme_color, color: '#000', border: 'none', borderRadius: 8, fontSize: 16, fontWeight: 800, cursor: saving ? 'wait' : 'pointer' }}>
          {saving ? 'Enregistrement...' : 'Sauvegarder toutes les modifications'}
        </button>
      </form>

      {showGuideModal && createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={() => setShowGuideModal(false)}>
          <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 16, padding: 32, width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: colors.textMain, display: 'flex', alignItems: 'center', gap: 10 }}>📖 Guide de la Page Premium</h2>
              <button onClick={() => setShowGuideModal(false)} style={{ background: 'transparent', border: 'none', color: colors.textMuted, fontSize: 24, cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20, color: colors.textMain }}>
              <div style={{ padding: 16, background: colors.inputBg, borderRadius: 8, borderLeft: `4px solid ${form.theme_color}` }}>
                <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>🎨 1. Identité Visuelle</h3>
                <p style={{ margin: 0, fontSize: 14, color: colors.textMuted, lineHeight: 1.5 }}>Personnalise ton univers ! Change ta <strong>couleur de thème</strong>, ta <strong>typographie</strong>, ajoute un <strong>avatar</strong> et une <strong>vidéo de fond</strong> dans la section "Identité & Thème".</p>
              </div>
              <div style={{ padding: 16, background: colors.inputBg, borderRadius: 8, borderLeft: `4px solid ${form.theme_color}` }}>
                <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>🎵 2. Uploader tes Sons</h3>
                <p style={{ margin: 0, fontSize: 14, color: colors.textMuted, lineHeight: 1.5 }}>Dans la section "Ma Musique", clique sur <strong>+ Uploader un MP3</strong>. Le système lira automatiquement les tags ID3.</p>
              </div>
              <div style={{ padding: 16, background: colors.inputBg, borderRadius: 8, borderLeft: `4px solid #b0b0b0` }}>
                <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>📻 3. Ta Webradio (Exclusivité Premium)</h3>
                <p style={{ margin: 0, fontSize: 14, color: colors.textMuted, lineHeight: 1.5 }}>Gère ta programmation et tes jingles dans le <strong>Radio Manager</strong> dédié. Un bouton "Écouter la Radio" apparaît sur ta page publique.</p>
              </div>
              <div style={{ padding: 16, background: colors.inputBg, borderRadius: 8, borderLeft: `4px solid #b0b0b0` }}>
                <h3 style={{ margin: '0 0 8px', fontSize: 16 }}>🔴 4. Passer en Direct Audio</h3>
                <p style={{ margin: 0, fontSize: 14, color: colors.textMuted, lineHeight: 1.5 }}>Utilise un logiciel de streaming (Mixlr, Butt, OBS...) pour générer un lien de flux audio. Colle ce lien dans le <strong>Radio Manager</strong> et clique sur "Passer en Direct".</p>
              </div>
            </div>
            <button onClick={() => setShowGuideModal(false)} style={{ marginTop: 24, width: '100%', padding: 14, background: form.theme_color, color: '#000', border: 'none', borderRadius: 8, fontWeight: 800, fontSize: 14, cursor: 'pointer' }}>J'ai compris, c'est parti ! 🚀</button>
          </div>
        </div>,
        document.body
      )}

      {showUploadModal && createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 16, padding: 32, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: colors.textMain }}>Uploader un son</h2>
              <button onClick={() => setShowUploadModal(false)} style={{ background: 'transparent', border: 'none', color: colors.textMuted, fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={handleUploadSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Fichier Audio (MP3, WAV) *</label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, cursor: 'pointer' }}>
                  <span style={{ background: form.theme_color, color: '#000', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 800 }}>📁 Choisir</span>
                  <span style={{ fontSize: 13, color: colors.textMain, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{audioFile ? audioFile.name : 'Aucun fichier choisi'}</span>
                  <input type="file" accept="audio/*" onChange={handleAudioFileChange} required style={{ display: 'none' }} />
                </label>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Image de couverture (Optionnel)</label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, cursor: 'pointer' }}>
                  <span style={{ background: form.theme_color, color: '#000', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 800 }}>📁 Choisir</span>
                  <span style={{ fontSize: 13, color: colors.textMain, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{coverFile ? coverFile.name : 'Aucun fichier choisi'}</span>
                  <input type="file" accept="image/*" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} style={{ display: 'none' }} />
                </label>
                {coverFile && (
                  <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={URL.createObjectURL(coverFile)} alt="Cover preview" style={{ width: 50, height: 50, borderRadius: 6, objectFit: 'cover', border: `1px solid ${colors.borderLight}` }} />
                    <span style={{ fontSize: 11, color: '#ffffff' }}>Pochette chargée ✓</span>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Titre *</label>
                  <input type="text" value={uploadForm.title} onChange={e => setUploadForm({...uploadForm, title: e.target.value})} required style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Artiste *</label>
                  <input type="text" value={uploadForm.artist} onChange={e => setUploadForm({...uploadForm, artist: e.target.value})} required style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Genre</label>
                  <input type="text" value={uploadForm.genre} onChange={e => setUploadForm({...uploadForm, genre: e.target.value})} placeholder="Ex: Techno" style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>BPM</label>
                  <input type="number" value={uploadForm.bpm} onChange={e => setUploadForm({...uploadForm, bpm: e.target.value})} placeholder="128" style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Clé</label>
                  <input type="text" value={uploadForm.song_key} onChange={e => setUploadForm({...uploadForm, song_key: e.target.value})} placeholder="Am" style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Lien d'achat (Beatport, etc.)</label>
                  <input type="url" value={uploadForm.purchase_url} onChange={e => setUploadForm({...uploadForm, purchase_url: e.target.value})} placeholder="https://..." style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>Code d'intégration (iframe)</label>
                  <textarea value={uploadForm.embed_code} onChange={e => setUploadForm({...uploadForm, embed_code: e.target.value})} placeholder="<iframe src='...'></iframe>" rows={2} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, color: colors.textMain, fontFamily: 'monospace', fontSize: 11 }} />
                </div>
              </div>
              <div style={{ padding: 16, background: colors.inputBg, borderRadius: 8, border: `1px solid ${colors.borderLight}`, marginTop: 4 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                  <input type="checkbox" checked={uploadForm.is_downloadable} onChange={e => setUploadForm({...uploadForm, is_downloadable: e.target.checked})} style={{ width: 18, height: 18, accentColor: form.theme_color, cursor: 'pointer' }} />
                  <span style={{ fontSize: 14, fontWeight: 600, color: colors.textMain }}>Autoriser le téléchargement gratuit de ce son</span>
                </label>
              </div>
              <div style={{ padding: 12, background: colors.inputBg, borderRadius: 8, border: `1px dashed ${colors.borderLight}`, marginTop: 4 }}>
                <p style={{ margin: '0 0 10px 0', fontSize: 12, color: colors.textLight, fontWeight: 'bold' }}>Personnalisation visuelle du Player (Optionnel)</p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <label style={{ fontSize: 12, color: colors.textMuted }}>Couleur :</label>
                    <input type="color" value={uploadForm.player_bg_color} onChange={e => setUploadForm({...uploadForm, player_bg_color: e.target.value})} style={{ width: 30, height: 30, padding: 0, background: 'transparent', border: 'none', cursor: 'pointer' }} />
                  </div>
                  <div style={{ flex: 1, display: 'flex', gap: 8, minWidth: 200, alignItems: 'center' }}>
                    <input type="url" placeholder="URL d'une image de fond (https://...)" value={uploadForm.player_bg_image_url} onChange={e => setUploadForm({...uploadForm, player_bg_image_url: e.target.value})} style={{ flex: 1, padding: 8, background: colors.panelBg, border: `1px solid ${colors.borderLight}`, color: colors.textMain, borderRadius: 4, fontSize: 12 }} />
                    <label style={{ background: uploadingPlayerBg ? colors.borderLight : '#ffffff', color: '#000', padding: '8px 12px', borderRadius: 4, cursor: uploadingPlayerBg ? 'wait' : 'pointer', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {uploadingPlayerBg ? 'Upload...' : '📁 Choisir'}
                      <input type="file" accept="image/*" onChange={(e) => handlePlayerBgUpload(e, 'upload')} disabled={uploadingPlayerBg} style={{ display: 'none' }} />
                    </label>
                  </div>
                </div>
                {uploadForm.player_bg_image_url && (
                  <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={uploadForm.player_bg_image_url} alt="Aperçu" style={{ width: 60, height: 40, borderRadius: 4, objectFit: 'cover', border: `1px solid ${colors.border}` }} />
                    <span style={{ fontSize: 11, color: '#ffffff' }}>Image de fond chargée ✓</span>
                  </div>
                )}
              </div>
              <button type="submit" disabled={uploading} style={{ marginTop: 12, padding: 14, background: form.theme_color, color: '#000', border: 'none', borderRadius: 8, fontWeight: 800, fontSize: 14, cursor: uploading ? 'wait' : 'pointer' }}>
                {uploading ? 'Upload en cours...' : 'Publier le son'}
              </button>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};