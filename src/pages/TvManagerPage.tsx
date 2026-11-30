// src/pages/TvManagerPage.tsx
// Page dédiée de gestion de la chaîne TV (accessible depuis l'Espace Artiste).
import React from 'react';
import { TvManager } from '../components/TvManager';
import { useTheme } from '../contexts/ThemeContext';
import { PageMeta } from '../components/PageMeta';
import { Link } from 'react-router-dom';

export const TvManagerPage: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const colors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    panelBg: isDark ? '#121212' : '#ffffff',
    border: isDark ? '#222222' : '#e5e7eb',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#888888' : '#666666',
    inputBg: isDark ? '#0a0a0a' : '#f3f4f6',
  };

  return (
    <div style={{ minHeight: '100vh', background: colors.bg, color: colors.textMain, fontFamily: 'Inter, sans-serif', transition: 'background 0.3s ease' }}>
      <PageMeta title="TV Manager — ELEKTRAQ" />
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '40px 20px 80px' }}>
        <Link to="/settings" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: colors.textMuted, textDecoration: 'none', fontSize: 14, fontWeight: 700, marginBottom: 20 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          Retour à l'Espace Artiste
        </Link>
        <TvManager colors={colors} isDark={isDark} />
      </div>
    </div>
  );
};
