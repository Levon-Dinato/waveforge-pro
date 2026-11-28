// src/components/LanguageSwitcher.tsx
import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../contexts/ThemeContext';

const LANGS = [
  { code: 'fr', flag: '🇫🇷', label: 'Français' },
  { code: 'en', flag: '🇬🇧', label: 'English' },
];

export const LanguageSwitcher: React.FC = () => {
  const { i18n } = useTranslation();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const currentLang = LANGS.find((l) => l.code.startsWith(i18n.language)) || LANGS[0];

  const colors = {
    btnBg: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
    btnBgHover: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
    btnBorder: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.15)',
    btnBorderHover: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.3)',
    text: isDark ? '#ffffff' : '#1a1a1a',
    dropBg: isDark
      ? 'linear-gradient(135deg, rgba(15,18,28,0.98), rgba(10,12,20,0.99))'
      : 'linear-gradient(135deg, #ffffff, #f3f4f6)',
    dropBorder: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.12)',
    dropShadow: isDark ? '0 10px 30px rgba(0,0,0,0.7)' : '0 10px 30px rgba(0,0,0,0.15)',
    itemActiveBg: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.07)',
    itemHoverBg: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
    checkColor: isDark ? '#b0b0b0' : '#888888',
  };

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const changeLang = (code: string) => {
    i18n.changeLanguage(code);
    setOpen(false);
  };

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 14px',
          background: colors.btnBg,
          border: `1px solid ${colors.btnBorder}`,
          borderRadius: 8,
          color: colors.text,
          cursor: 'pointer',
          fontFamily: 'monospace',
          fontSize: 12,
          fontWeight: 700,
          transition: 'all 0.15s',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.background = colors.btnBgHover;
          e.currentTarget.style.borderColor = colors.btnBorderHover;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.background = colors.btnBg;
          e.currentTarget.style.borderColor = colors.btnBorder;
        }}
      >
        <span style={{ fontSize: 16 }}>{currentLang.flag}</span>
        <span>{currentLang.code.toUpperCase()}</span>
        <span style={{ fontSize: 10, opacity: 0.6 }}>▼</span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            marginTop: 6,
            background: colors.dropBg,
            border: `1px solid ${colors.dropBorder}`,
            borderRadius: 10,
            padding: 6,
            minWidth: 160,
            boxShadow: colors.dropShadow,
            zIndex: 1000,
            whiteSpace: 'nowrap',
          }}
        >
          {LANGS.map((lang) => {
            const isActive = i18n.language.startsWith(lang.code);
            return (
              <button
                key={lang.code}
                onClick={() => changeLang(lang.code)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  width: '100%',
                  padding: '10px 12px',
                  background: isActive ? colors.itemActiveBg : 'transparent',
                  border: 'none',
                  color: colors.text,
                  cursor: 'pointer',
                  fontFamily: 'monospace',
                  fontSize: 12,
                  fontWeight: isActive ? 700 : 500,
                  borderRadius: 6,
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.background = colors.itemHoverBg;
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = 'transparent';
                }}
              >
                <span style={{ fontSize: 16 }}>{lang.flag}</span>
                <span style={{ flex: 1 }}>{lang.label}</span>
                {isActive && <span style={{ color: colors.checkColor, fontSize: 14 }}>✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
