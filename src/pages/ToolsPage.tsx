// src/pages/ToolsPage.tsx
import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import { ArtistToolkit } from '../components/ArtistToolkit';

const TOOLS = [
  {
    path: '/submit',
    title: 'Soumettre un son',
    desc: 'Upload ton titre dans le record pool et génère un Smart Link vers les plateformes.',
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>,
    color: '#94c748'
  },
  {
    path: '/mastering',
    title: 'Mastering',
    desc: 'Donne de la puissance à tes morceaux avec notre chaîne de mastering pro.',
    icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>,
    color: '#94c748'
  },
];

export const ToolsPage: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const colors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    panelBg: isDark ? '#1c1c1c' : '#ffffff',
    iconBg: isDark ? '#121212' : '#f3f4f6',
    border: isDark ? '#2a2a2a' : '#e5e7eb',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#999999' : '#666666',
    textLight: isDark ? '#666666' : '#888888',
  };

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '60px 20px', color: colors.textMain, fontFamily: 'Inter, sans-serif', background: colors.bg, minHeight: '100vh', transition: 'background 0.3s ease, color 0.3s ease' }}>
      
      {/* En-tête minimaliste */}
      <div style={{ marginBottom: 48, textAlign: 'center', borderBottom: `1px solid ${colors.border}`, paddingBottom: 24 }}>
        <div style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '2px', color: '#94c748', marginBottom: 12 }}>
          ELEKTRAQ Pro
        </div>
        <h1 style={{ fontSize: 'clamp(1.8rem, 4vw, 2.4rem)', fontWeight: 900, margin: '0 0 8px 0', letterSpacing: '-0.03em', color: colors.textMain }}>
          La boîte à outils de l'artiste
        </h1>
        <p style={{ color: colors.textMuted, fontSize: '0.9rem', margin: 0 }}>
          Tout ce dont vous avez besoin pour propulser votre carrière, centralisé au même endroit.
        </p>
      </div>

      {/* Grille d'outils */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', 
        gap: 16 
      }}>
        {TOOLS.map((tool) => (
          <Link 
            key={tool.path} 
            to={tool.path}
            style={{ textDecoration: 'none' }}
          >
            <div style={{ 
              background: colors.panelBg,
              border: `1px solid ${colors.border}`,
              borderRadius: 8, 
              padding: 20,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              transition: 'all 0.2s ease',
              cursor: 'pointer',
              boxShadow: isDark ? 'none' : '0 4px 15px rgba(0,0,0,0.03)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.borderColor = tool.color;
              e.currentTarget.style.boxShadow = isDark ? `0 4px 20px ${tool.color}20` : `0 10px 25px ${tool.color}30`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.borderColor = colors.border;
              e.currentTarget.style.boxShadow = isDark ? 'none' : '0 4px 15px rgba(0,0,0,0.03)';
            }}
            >
              <div style={{ 
                width: 48, 
                height: 48, 
                borderRadius: 10, 
                background: colors.iconBg,
                border: `1px solid ${colors.border}`,
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                fontSize: 24,
                marginBottom: 16,
              }}>
                {tool.icon}
              </div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: '0 0 8px 0', color: colors.textMain }}>
                {tool.title}
              </h2>
              <p style={{ color: colors.textMuted, fontSize: '0.85rem', lineHeight: 1.5, margin: 0, flex: 1 }}>
                {tool.desc}
              </p>
              <div style={{ 
                marginTop: 20, 
                color: colors.textLight,
                fontSize: '0.8rem', 
                fontWeight: 600, 
                display: 'flex', 
                alignItems: 'center', 
                gap: 4,
                transition: 'color 0.2s ease'
              }}
              className="tool-link-text"
              >
                Lancer l'outil <span>→</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <ArtistToolkit />

      {/* Petit effet hover pour le texte "Lancer l'outil" */}
      <style>{`
        a:hover .tool-link-text {
          color: #ffffff;
        }
      `}</style>
    </div>
  );
};