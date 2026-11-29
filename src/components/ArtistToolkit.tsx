// src/components/ArtistToolkit.tsx
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { generatePromoCard } from '../utils/promoCard';
import type { PromoFont } from '../utils/promoCard';
import { useTheme } from '../contexts/ThemeContext';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

const Icons = {
  link: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>,
  image: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>,
  music: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>,
  globe: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>,
  shield: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>,
  chart: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>,
  sliders: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line></svg>,
  close: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>,
  check: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>,
};

export const ArtistToolkit: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiImageUrl, setAiImageUrl] = useState<string | null>(null);

  const [smartLinkData, setSmartLinkData] = useState({ 
    title: '', slug: '', coverUrl: '', spotify: '', apple: '', soundcloud: '', youtube: '' 
  });
  const [promoData, setPromoData] = useState({ title: '', coverUrl: '', artistName: '', releaseDate: '' });
  const [cardFormat, setCardFormat] = useState<'square' | 'story' | 'wide'>('square');
  const [cardMood, setCardMood] = useState<'minimal' | 'electro' | 'hiphop' | 'jazz' | 'rock' | 'pop' | 'rnb' | 'chill'>('minimal');
  const [cardDesign, setCardDesign] = useState<'cover' | 'split' | 'minimal' | 'accent'>('cover');
  const [cardBadge, setCardBadge] = useState(false);
  const [cardFont, setCardFont] = useState<PromoFont>('inter');
  const [cardHideBrand, setCardHideBrand] = useState(false);
  const [titleColor, setTitleColor] = useState('');
  const [artistColor, setArtistColor] = useState('');
  const [badgeColor, setBadgeColor] = useState('');
  const [cardShowTitle, setCardShowTitle] = useState(true);
  const [cardShowArtist, setCardShowArtist] = useState(true);
  const [pitchData, setPitchData] = useState({ title: '', url: '', message: '' });
  
  // Pour stocker le lien généré
  const [generatedLink, setGeneratedLink] = useState('');

  const colors = {
    bg: isDark ? '#050505' : '#f5f5f7',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? 'rgba(255,255,255,0.6)' : '#666666',
    border: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
    cardBg: isDark ? '#121212' : '#ffffff',
    accent: isDark ? '#ffffff' : '#111111',
    inputBg: isDark ? '#0a0a0a' : '#f3f4f6',
    modalBg: isDark ? '#121212' : '#ffffff',
  };

  const TOOLS = [
    { id: 'submit', icon: Icons.music, title: "Soumettre un son", desc: "Upload ton titre dans le record pool et génère un Smart Link vers les plateformes.", color: '#94c748' },
    { id: 'mastering', icon: Icons.sliders, title: "Mastering", desc: "Donne de la puissance à tes morceaux avec notre chaîne de mastering pro.", color: '#94c748' },
    { id: 'smartlink', icon: Icons.link, title: "Smart Link", desc: "Créez un lien unique pour regrouper toutes vos plateformes (Spotify, Apple, etc.).", color: '#94c748' },
    { id: 'promo', icon: Icons.image, title: "Cartes Promo", desc: "Générez de belles images (format Instagram) avec la pochette de votre son.", color: '#94c748' },
    { id: 'pitch', icon: Icons.music, title: "Pitch Playlist", desc: "Soumettez votre son pour une chance d'être ajouté à la playlist officielle ELEKTRAQ.", color: '#94c748' },
    { id: 'premium', icon: Icons.globe, title: "Ma Page Premium", desc: "Personnalisez votre page artiste, vos couleurs et vos modules.", color: '#94c748' },
    { id: 'stats', icon: Icons.chart, title: "Mes Statistiques", desc: "Consultez vos vues, écoutes et téléchargements en temps réel.", color: '#94c748' },
    { id: 'support', icon: Icons.shield, title: "Support Prioritaire", desc: "Un problème ? Une question ? Contactez directement l'équipe ELEKTRAQ.", color: '#94c748' }
  ];

  const handleToolClick = (toolId: string) => {
    if (!user) {
      alert("🔒 Connectez-vous pour accéder aux outils artistes.");
      navigate('/auth');
      return;
    }
    setIsSuccess(false);
    setGeneratedLink('');
    if (toolId === 'submit') navigate('/submit');
    else if (toolId === 'mastering') navigate('/mastering');
    else if (toolId === 'premium') navigate('/settings');
    else if (toolId === 'stats') navigate(`/premium/${user.user_metadata?.username || user.id}`);
    else if (toolId === 'support') window.location.href = "mailto:djcontrolradiotv1@gmail.com";
    else setActiveModal(toolId);
  };

  const closeModal = () => {
    setActiveModal(null);
    setIsSuccess(false);
  };

  // --- SMART LINK SUBMIT ---
  const handleGenerateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !smartLinkData.title || !smartLinkData.slug) return;

    setIsSubmitting(true);
    try {
      const cleanSlug = smartLinkData.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-');
      
      const { error } = await supabase.from('smart_links').insert({
        user_id: user.id,
        title: smartLinkData.title,
        slug: cleanSlug,
        cover_url: smartLinkData.coverUrl,
        spotify_url: smartLinkData.spotify,
        apple_url: smartLinkData.apple,
        soundcloud_url: smartLinkData.soundcloud,
        youtube_url: smartLinkData.youtube,
      });

      if (error) {
        if (error.code === '23505') throw new Error("Ce lien (slug) est déjà utilisé. Essayez-en un autre.");
        throw error;
      }

      const finalUrl = `${window.location.origin}/link/${cleanSlug}`;
      setGeneratedLink(finalUrl);
      setIsSuccess(true);
      
    } catch (err: any) {
      alert("Erreur : " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- EXPORT IMAGE ---
  const handleGenerateCard = async () => {
    if (!promoData.title) { alert('Renseigne au moins le titre du son.'); return; }
    setIsSubmitting(true);
    try {
      const dataUrl = await generatePromoCard({
        coverUrl: promoData.coverUrl,
        title: promoData.title,
        artist: promoData.artistName,
        format: cardFormat,
        mood: cardMood,
        design: cardDesign,
        releaseDate: promoData.releaseDate,
        badge: cardBadge,
        font: cardFont,
        hideBrand: cardHideBrand,
        titleColor: titleColor,
        artistColor: artistColor,
        badgeColor: badgeColor,
        showTitle: cardShowTitle,
        showArtist: cardShowArtist,
      });
      const link = document.createElement('a');
      link.download = `elektraq-promo-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de la génération de la carte.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCoverFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPromoData((prev) => ({ ...prev, coverUrl: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAI = async () => {
    if (!aiPrompt.trim()) { alert('Décris ta pochette.'); return; }
    setAiGenerating(true);
    setAiImageUrl(null);
    try {
      const res = await fetch('/api/generate-cover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt, aspect_ratio: cardFormat === 'story' ? '9:16' : cardFormat === 'wide' ? '16:9' : '1:1' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur');
      setAiImageUrl(data.imageUrl);
      setPromoData((prev) => ({ ...prev, coverUrl: data.imageUrl }));
    } catch (err: any) {
      alert('Erreur : ' + (err.message || 'IA non configurée'));
    } finally {
      setAiGenerating(false);
    }
  };

  useEffect(() => {
    if (activeModal !== 'promo') return;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const url = await generatePromoCard({
          coverUrl: promoData.coverUrl,
          title: promoData.title,
          artist: promoData.artistName,
          format: cardFormat,
          mood: cardMood,
          design: cardDesign,
          releaseDate: promoData.releaseDate,
          badge: cardBadge,
          font: cardFont,
          hideBrand: cardHideBrand,
          titleColor: titleColor,
          artistColor: artistColor,
          badgeColor: badgeColor,
          showTitle: cardShowTitle,
          showArtist: cardShowArtist,
        });
        if (!cancelled) setPreviewUrl(url);
      } catch {
        // ignore
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [activeModal, promoData, cardFormat, cardMood, cardDesign, cardBadge, cardFont, cardHideBrand, titleColor, artistColor, badgeColor, cardShowTitle, cardShowArtist]);

  // --- PITCH SUBMIT ---
  const handlePitchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from('pitch_submissions').insert({
        user_id: user.id,
        artist_name: user.user_metadata?.username || 'Artiste ELEKTRAQ',
        track_title: pitchData.title,
        track_url: pitchData.url,
        message: pitchData.message
      });

      if (error) throw error;
      
      setIsSuccess(true);
      setPitchData({ title: '', url: '', message: '' });
    } catch (err: any) {
      alert("Erreur : " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 20px', position: 'relative' }}>
      
      <div className="toolkit-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
        {TOOLS.map((tool, index) => (
          <div 
            key={index}
            onClick={() => handleToolClick(tool.id)}
            style={{
              background: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 8,
              padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left',
              position: 'relative', transition: 'all 0.2s ease', cursor: 'pointer',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#94c748';
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(148,199,72,0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = colors.border;
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div style={{ width: 48, height: 48, borderRadius: 10, background: 'rgba(148,199,72,0.12)', color: '#94c748', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16, border: `1px solid ${colors.border}` }}>
              {tool.icon}
            </div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: colors.textMain, margin: '0 0 8px 0' }}>{tool.title}</h3>
            <p style={{ fontSize: '0.85rem', color: colors.textMuted, lineHeight: 1.5, margin: 0, flex: 1 }}>{tool.desc}</p>
            <div style={{ marginTop: 20, fontSize: '0.8rem', fontWeight: 600, color: colors.textMuted }}>
              Lancer l'outil →
            </div>
          </div>
        ))}
      </div>

      {/* ✅ MODALES */}
      {activeModal && createPortal(
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }} onClick={closeModal}>
          <div style={{ background: colors.modalBg, border: `1px solid ${colors.border}`, borderRadius: 24, padding: 32, width: '100%', maxWidth: activeModal === 'promo' ? 1120 : 500, maxHeight: '90vh', overflowY: 'auto', position: 'relative' }} onClick={(e) => e.stopPropagation()}>
            
            <button onClick={closeModal} style={{ position: 'absolute', top: 24, right: 24, background: 'transparent', border: 'none', color: colors.textMuted, cursor: 'pointer' }}>
              {Icons.close}
            </button>

            {/* --- MODALE SMART LINK --- */}
            {activeModal === 'smartlink' && (
              <>
                {isSuccess ? (
                  <div style={{ textAlign: 'center', padding: '20px 0' }}>
                    <div style={{ color: '#b0b0b0', marginBottom: 16, display: 'flex', justifyContent: 'center' }}>{Icons.check}</div>
                    <h2 style={{ fontSize: 24, fontWeight: 900, color: colors.textMain, marginBottom: 8 }}>Smart Link créé !</h2>
                    <p style={{ fontSize: 14, color: colors.textMuted, marginBottom: 16 }}>Voici votre lien à partager en bio :</p>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input type="text" readOnly value={generatedLink} style={{ flex: 1, padding: 12, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain, fontSize: 13 }} />
                      <button onClick={() => { navigator.clipboard.writeText(generatedLink); alert('Copié !'); }} style={{ padding: '0 16px', background: '#b0b0b0', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 700, cursor: 'pointer' }}>Copier</button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleGenerateLink}>
                    <h2 style={{ fontSize: 24, fontWeight: 900, color: colors.textMain, marginBottom: 8 }}>Créer un Smart Link</h2>
                    <p style={{ fontSize: 13, color: colors.textMuted, marginBottom: 24 }}>Regroupez tous vos liens sur une seule page.</p>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 4, fontWeight: 700 }}>Titre du morceau *</label>
                        <input type="text" required value={smartLinkData.title} onChange={e => setSmartLinkData({...smartLinkData, title: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="Ex: Take On Me" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 4, fontWeight: 700 }}>Lien personnalisé (URL) *</label>
                        <div style={{ display: 'flex', alignItems: 'center', background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, paddingLeft: 10 }}>
                          <span style={{ fontSize: 13, color: colors.textMuted }}>elektraq.dj/link/</span>
                          <input type="text" required value={smartLinkData.slug} onChange={e => setSmartLinkData({...smartLinkData, slug: e.target.value.toLowerCase().replace(/\s+/g, '-')})} style={{ flex: 1, padding: 10, background: 'transparent', border: 'none', color: colors.textMain, outline: 'none' }} placeholder="take-on-me" />
                        </div>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 4, fontWeight: 700 }}>URL de la pochette (Optionnel)</label>
                        <input type="url" value={smartLinkData.coverUrl} onChange={e => setSmartLinkData({...smartLinkData, coverUrl: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="https://..." />
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <input type="url" value={smartLinkData.spotify} onChange={e => setSmartLinkData({...smartLinkData, spotify: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="Lien Spotify" />
                        <input type="url" value={smartLinkData.apple} onChange={e => setSmartLinkData({...smartLinkData, apple: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="Lien Apple Music" />
                        <input type="url" value={smartLinkData.soundcloud} onChange={e => setSmartLinkData({...smartLinkData, soundcloud: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="Lien SoundCloud" />
                        <input type="url" value={smartLinkData.youtube} onChange={e => setSmartLinkData({...smartLinkData, youtube: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="Lien YouTube" />
                      </div>
                      
                      <button type="submit" disabled={isSubmitting} style={{ marginTop: 10, padding: 16, background: '#b0b0b0', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 800, cursor: isSubmitting ? 'wait' : 'pointer' }}>
                        {isSubmitting ? 'Création...' : 'Générer mon lien'}
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}

            {/* --- MODALE CARTES PROMO --- */}
            {activeModal === 'promo' && (
              <div>
                <h2 style={{ fontSize: 24, fontWeight: 900, color: colors.textMain, marginBottom: 8 }}>Générateur de Cartes</h2>
                <p style={{ fontSize: 13, color: colors.textMuted, marginBottom: 20 }}>Crée une carte promo 1080 px prête à poster, ou génère-la par IA.</p>

                <div className="promo-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(440px, 1.35fr) minmax(360px, 1fr)', gap: 32, alignItems: 'start' }}>
                  {/* Aperçu (gauche, plus grand + sticky) */}
                  <div style={{ position: 'sticky', top: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {previewUrl ? (
                      <img src={previewUrl} alt="Aperçu" style={{ width: '100%', borderRadius: 12, border: `1px solid ${colors.border}`, display: 'block' }} />
                    ) : (
                      <div style={{ aspectRatio: cardFormat === 'story' ? '9/16' : cardFormat === 'wide' ? '16/9' : '1/1', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 12, border: `1px solid ${colors.border}`, color: colors.textMuted, fontSize: 13 }}>Aperçu</div>
                    )}

                  </div>

                  {/* Contrôles (droite) */}
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: '#94c748', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>1. Le morceau</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Titre du son</label>
                        <input type="text" value={promoData.title} onChange={e => setPromoData({...promoData, title: e.target.value})} style={{ width: '100%', padding: 12, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="Ex: Take On Me" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Nom de l'artiste</label>
                        <input type="text" value={promoData.artistName} onChange={e => setPromoData({...promoData, artistName: e.target.value})} style={{ width: '100%', padding: 12, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="Ex: Levon & Dinato" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Cover (pochette)</label>
                        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, background: colors.inputBg, border: `1px dashed ${colors.border}`, borderRadius: 8, color: colors.textMuted, cursor: 'pointer', fontSize: 13, marginBottom: 8 }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                          Importer depuis ton PC
                          <input type="file" accept="image/*" onChange={handleCoverFile} style={{ display: 'none' }} />
                        </label>
                        <input type="url" value={promoData.coverUrl} onChange={e => setPromoData({...promoData, coverUrl: e.target.value})} style={{ width: '100%', padding: 12, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="…ou colle l'URL de la cover" />
                      </div>
                    </div>

                    <div style={{ fontSize: 13, fontWeight: 800, color: '#94c748', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>2. Style</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div>
                          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Format</label>
                          <select value={cardFormat} onChange={e => setCardFormat(e.target.value as any)} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }}>
                            <option value="square">Carré (1080×1080)</option>
                            <option value="story">Story (1080×1920)</option>
                            <option value="wide">16:9 (1080×608)</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Ambiance</label>
                          <select value={cardMood} onChange={e => setCardMood(e.target.value as any)} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }}>
                            <option value="minimal">Minimal</option>
                            <option value="electro">Électro</option>
                            <option value="hiphop">Hip Hop</option>
                            <option value="jazz">Jazz / Soul</option>
                            <option value="rock">Rock / Indie</option>
                            <option value="pop">Pop</option>
                            <option value="rnb">R&B</option>
                            <option value="chill">Chill / Ambient</option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Typographie</label>
                        <select value={cardFont} onChange={e => setCardFont(e.target.value as PromoFont)} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }}>
                          <option value="inter">Inter — moderne</option>
                          <option value="poppins">Poppins — géométrique</option>
                          <option value="montserrat">Montserrat — classique</option>
                          <option value="space-grotesk">Space Grotesk — tech</option>
                          <option value="syne">Syne — artistique</option>
                          <option value="bebas">Bebas Neue — condensé</option>
                          <option value="anton">Anton — impact</option>
                          <option value="archivo">Archivo Black — heavy</option>
                        </select>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div>
                          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Modèle</label>
                          <select value={cardDesign} onChange={e => setCardDesign(e.target.value as any)} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }}>
                            <option value="cover">Plein fond</option>
                            <option value="split">Image en haut</option>
                            <option value="minimal">Minimal (ronde)</option>
                            <option value="accent">Accent (halo)</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Date de sortie</label>
                          <input type="text" value={promoData.releaseDate} onChange={e => setPromoData({...promoData, releaseDate: e.target.value})} style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="12/2026" />
                        </div>
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: colors.textMain, cursor: 'pointer' }}>
                        <input type="checkbox" checked={cardBadge} onChange={e => setCardBadge(e.target.checked)} style={{ width: 16, height: 16 }} />
                        Ajouter le badge « Nouveauté »
                      </label>
                      <div style={{ paddingTop: 4 }}>
                        <div style={{ fontSize: 12, fontWeight: 800, color: '#94c748', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 }}>Couleurs & logo</div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                          <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Titre</label>
                            <input type="color" value={titleColor} onChange={e => setTitleColor(e.target.value)} style={{ width: '100%', height: 34, padding: 2, border: `1px solid ${colors.border}`, borderRadius: 8, background: colors.inputBg, cursor: 'pointer' }} />
                            <div style={{ fontSize: 10, color: colors.textMuted, marginTop: 4 }}>{titleColor || 'Auto'}</div>
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Artiste</label>
                            <input type="color" value={artistColor} onChange={e => setArtistColor(e.target.value)} style={{ width: '100%', height: 34, padding: 2, border: `1px solid ${colors.border}`, borderRadius: 8, background: colors.inputBg, cursor: 'pointer' }} />
                            <div style={{ fontSize: 10, color: colors.textMuted, marginTop: 4 }}>{artistColor || 'Auto'}</div>
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Badge</label>
                            <input type="color" value={badgeColor} onChange={e => setBadgeColor(e.target.value)} style={{ width: '100%', height: 34, padding: 2, border: `1px solid ${colors.border}`, borderRadius: 8, background: colors.inputBg, cursor: 'pointer' }} />
                            <div style={{ fontSize: 10, color: colors.textMuted, marginTop: 4 }}>{badgeColor || 'Auto'}</div>
                          </div>
                        </div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: colors.textMain, cursor: 'pointer', marginTop: 12 }}>
                          <input type="checkbox" checked={!cardHideBrand} onChange={e => setCardHideBrand(!e.target.checked)} style={{ width: 16, height: 16 }} />
                          Afficher le logo ELEKTRAQ
                        </label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: colors.textMain, cursor: 'pointer' }}>
                            <input type="checkbox" checked={cardShowTitle} onChange={e => setCardShowTitle(e.target.checked)} style={{ width: 16, height: 16 }} />
                            Afficher le titre
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: colors.textMain, cursor: 'pointer' }}>
                            <input type="checkbox" checked={cardShowArtist} onChange={e => setCardShowArtist(e.target.checked)} style={{ width: 16, height: 16 }} />
                            Afficher l'artiste
                          </label>
                        </div>
                      </div>
                    </div>

                    <div style={{ padding: 16, background: 'rgba(148,199,72,0.08)', border: '1px solid rgba(148,199,72,0.35)', borderRadius: 12, marginBottom: 16 }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#94c748', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>3. Générer une pochette par IA</div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: colors.textMuted, marginBottom: 6 }}>Décris ta pochette</label>
                      <textarea value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} rows={4} placeholder="Ex: pochette électro néon, ambiance futuriste" style={{ width: '100%', padding: 10, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain, resize: 'vertical', fontSize: 13 }} />
                      <button onClick={handleGenerateAI} disabled={aiGenerating} style={{ marginTop: 8, padding: 14, background: '#94c748', color: '#000', border: 'none', borderRadius: 8, fontWeight: 800, cursor: aiGenerating ? 'wait' : 'pointer', width: '100%', fontSize: 14 }}>{aiGenerating ? 'Génération en cours…' : 'Générer par IA'}</button>
                      {aiImageUrl && (
                        <div style={{ marginTop: 10, fontSize: 12, color: colors.textMuted, lineHeight: 1.5 }}>
                          <span style={{ color: '#94c748', fontWeight: 800 }}>✓ </span>
                          Image générée et appliquée comme pochette.{' '}
                          <a href={aiImageUrl} download target="_blank" rel="noopener noreferrer" style={{ color: '#94c748', fontWeight: 700 }}>Télécharger l'original</a>
                        </div>
                      )}
                    </div>

                    <button onClick={handleGenerateCard} style={{ width: '100%', padding: 16, background: colors.textMain, color: colors.bg, border: `1px solid ${colors.border}`, borderRadius: 8, fontWeight: 800, cursor: 'pointer' }}>{isSubmitting ? 'Génération…' : 'Générer la carte PNG (sans IA)'}</button>
                  </div>
                </div>
              </div>
            )}

            {/* --- MODALE PITCH PLAYLIST --- */}
            {activeModal === 'pitch' && (
              <>
                {isSuccess ? (
                  <div style={{ textAlign: 'center', padding: '40px 0' }}>
                    <div style={{ color: '#b0b0b0', marginBottom: 16, display: 'flex', justifyContent: 'center' }}>{Icons.check}</div>
                    <h2 style={{ fontSize: 24, fontWeight: 900, color: colors.textMain, marginBottom: 8 }}>Pitch envoyé !</h2>
                    <p style={{ fontSize: 14, color: colors.textMuted }}>Notre équipe écoutera votre son très prochainement.</p>
                    <button onClick={closeModal} style={{ marginTop: 24, padding: '12px 24px', background: colors.textMain, color: colors.bg, border: 'none', borderRadius: 8, fontWeight: 800, cursor: 'pointer' }}>Fermer</button>
                  </div>
                ) : (
                  <form onSubmit={handlePitchSubmit}>
                    <h2 style={{ fontSize: 24, fontWeight: 900, color: colors.textMain, marginBottom: 8 }}>Pitch Playlist</h2>
                    <p style={{ fontSize: 13, color: colors.textMuted, marginBottom: 24 }}>Soumettez votre son à notre équipe éditoriale.</p>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 8, fontWeight: 700 }}>Titre du son</label>
                        <input type="text" required value={pitchData.title} onChange={e => setPitchData({...pitchData, title: e.target.value})} style={{ width: '100%', padding: 12, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="Titre de votre track" />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 8, fontWeight: 700 }}>Lien d'écoute (SoundCloud, Drive...)</label>
                        <input type="url" required value={pitchData.url} onChange={e => setPitchData({...pitchData, url: e.target.value})} style={{ width: '100%', padding: 12, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain }} placeholder="https://..." />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 12, color: colors.textMuted, marginBottom: 8, fontWeight: 700 }}>Message (Optionnel)</label>
                        <textarea rows={3} value={pitchData.message} onChange={e => setPitchData({...pitchData, message: e.target.value})} style={{ width: '100%', padding: 12, background: colors.inputBg, border: `1px solid ${colors.border}`, borderRadius: 8, color: colors.textMain, resize: 'vertical' }} placeholder="Pourquoi ce son correspond à ELEKTRAQ ?" />
                      </div>
                      <button type="submit" disabled={isSubmitting} style={{ marginTop: 10, padding: 16, background: '#f97316', color: '#fff', border: 'none', borderRadius: 8, fontWeight: 800, cursor: isSubmitting ? 'wait' : 'pointer' }}>
                        {isSubmitting ? 'Envoi en cours...' : 'Envoyer le pitch'}
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}

          </div>
        </div>,
        document.body
      )}
    <style>{`@media (max-width: 640px) { .toolkit-grid { grid-template-columns: 1fr !important; } .promo-grid { grid-template-columns: 1fr !important; } .promo-grid > div:first-child { position: static !important; } }`}</style>
    </section>
  );
};