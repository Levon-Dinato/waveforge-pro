// src/pages/ToolsPage.tsx
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../contexts/ThemeContext';
import { ArtistToolkit } from '../components/ArtistToolkit';

export const ToolsPage: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const colors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    panelBg: isDark ? '#1c1c1c' : '#ffffff',
    border: isDark ? '#2a2a2a' : '#e5e7eb',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#999999' : '#666666',
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '60px 20px', color: colors.textMain, fontFamily: 'Inter, sans-serif', background: colors.bg, minHeight: '100vh', transition: 'background 0.3s ease, color 0.3s ease' }}>

      {/* En-tête */}
      <div style={{ marginBottom: 40, textAlign: 'center', borderBottom: `1px solid ${colors.border}`, paddingBottom: 24 }}>
        <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: '#94c748', marginBottom: 12 }}>
          {t('toolsPage.badge')}
        </div>
        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.4rem)', fontWeight: 900, margin: '0 0 8px 0', letterSpacing: '-0.03em', color: colors.textMain }}>
          {t('toolsPage.title')}
        </h1>
        <p style={{ color: colors.textMuted, fontSize: '0.9rem', margin: 0 }}>
          {t('toolsPage.subtitle')}
        </p>
      </div>

      <ArtistToolkit />
    </div>
  );
};
