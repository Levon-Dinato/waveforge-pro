// src/pages/PremiumLandingPage.tsx
import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { PayPalButton } from '../components/PayPalButton';

const FEATURES = [
  { icon: '✨', titleKey: 'premiumPage.features.page_title', descKey: 'premiumPage.features.page_desc' },
  { icon: '🎛️', titleKey: 'premiumPage.features.mastering_title', descKey: 'premiumPage.features.mastering_desc' },
  { icon: '📻', titleKey: 'premiumPage.features.radio_title', descKey: 'premiumPage.features.radio_desc' },
  { icon: '🔗', titleKey: 'premiumPage.features.smartlink_title', descKey: 'premiumPage.features.smartlink_desc' },
  { icon: '📊', titleKey: 'premiumPage.features.stats_title', descKey: 'premiumPage.features.stats_desc' },
  { icon: '🎨', titleKey: 'premiumPage.features.promo_title', descKey: 'premiumPage.features.promo_desc' },
];

const CHECKLIST = [
  { key: 'premiumPage.checklist.artistPage' },
  { key: 'premiumPage.checklist.mastering' },
  { key: 'premiumPage.checklist.radio' },
  { key: 'premiumPage.checklist.smartlinkStats' },
  { key: 'premiumPage.checklist.promo' },
  { key: 'premiumPage.checklist.support', mailto: true },
];

export const PremiumLandingPage: React.FC = () => {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const isPremium = profile?.is_premium;
  const [billing, setBilling] = useState<'monthly' | 'annual'>('monthly');
  const isMonthly = billing === 'monthly';

  const c = {
    bg: isDark ? '#05050a' : '#f5f5f7',
    textMain: isDark ? '#ffffff' : '#111111',
    textMuted: isDark ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.55)',
    textSoft: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)',
    border: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
    cardBg: isDark ? 'rgba(255,255,255,0.03)' : '#ffffff',
    cardBorder: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
  };

  const gold = '#e8c15a';

  return (
    <div style={{ minHeight: '100vh', background: c.bg, color: c.textMain, fontFamily: 'Inter, sans-serif', position: 'relative', overflow: 'hidden', transition: 'background 0.3s ease, color 0.3s ease' }}>
      <Helmet>
        <title>{t('premiumPage.title')}</title>
        <meta name="description" content={t('premiumPage.metaDescription')} />
      </Helmet>

      {/* Halo de fond subtil */}
      <div aria-hidden style={{ position: 'absolute', top: -200, left: '50%', transform: 'translateX(-50%)', width: 900, height: 900, background: isDark ? 'radial-gradient(circle, rgba(255,255,255,0.08), transparent 60%)' : 'radial-gradient(circle, rgba(0,0,0,0.05), transparent 60%)', borderRadius: '50%', pointerEvents: 'none' }} />

      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '80px 24px 100px', position: 'relative' }}>
        {/* ===== HERO ===== */}
        <header style={{ textAlign: 'center', marginBottom: 80 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 18px', borderRadius: 30, border: `1px solid ${c.border}`, background: c.cardBg, fontSize: 12, fontWeight: 700, letterSpacing: '2px', textTransform: 'uppercase', color: c.textMain, marginBottom: 28 }}>
            <span style={{ color: gold }}>✦</span> {t('premiumPage.badge')}
          </div>
          <h1 style={{ fontSize: 'clamp(2.4rem, 6vw, 4rem)', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1.05, margin: '0 0 20px' }}>
            {t('premiumPage.heroTitle1')}<br />
            <span style={{ background: isDark ? 'linear-gradient(90deg, #ffffff, #b9b9b9)' : 'linear-gradient(90deg, #111111, #555555)', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', color: 'transparent' }}>{t('premiumPage.heroTitle2')}</span>
          </h1>
          <p style={{ fontSize: 18, color: c.textMuted, maxWidth: 560, margin: '0 auto', lineHeight: 1.7 }}>
            {t('premiumPage.heroSub')}
          </p>
        </header>

        {/* ===== GRILLE DE FONCTIONNALITÉS ===== */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16, marginBottom: 80 }}>
          {FEATURES.map((f) => (
            <div
              key={f.titleKey}
              style={{
                background: c.cardBg,
                border: `1px solid ${c.cardBorder}`,
                borderRadius: 16,
                padding: 24,
                transition: 'transform 0.25s ease, border-color 0.25s ease',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)'; (e.currentTarget as HTMLDivElement).style.borderColor = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.transform = 'none'; (e.currentTarget as HTMLDivElement).style.borderColor = c.cardBorder; }}
            >
              <div style={{ width: 48, height: 48, borderRadius: 12, background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, marginBottom: 16 }}>{f.icon}</div>
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: '0 0 6px' }}>{t(f.titleKey)}</h3>
              <p style={{ fontSize: 13.5, color: c.textMuted, lineHeight: 1.55, margin: 0 }}>{t(f.descKey)}</p>
            </div>
          ))}
        </div>

        {/* ===== TARIF ===== */}
        <div style={{ maxWidth: 520, margin: '0 auto' }}>
          <div style={{ background: c.cardBg, border: `1px solid ${c.cardBorder}`, borderRadius: 24, padding: 40, textAlign: 'center', backdropFilter: 'blur(20px)' }}>
            <div style={{ display: 'flex', gap: 8, background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', borderRadius: 12, padding: 4, marginBottom: 28 }}>
              <button onClick={() => setBilling('monthly')} style={{ flex: 1, padding: '12px 16px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: 14, background: billing === 'monthly' ? (isDark ? '#ffffff' : '#111111') : 'transparent', color: billing === 'monthly' ? (isDark ? '#000' : '#fff') : c.textMuted }}>
                {t('premiumPage.monthly')}
              </button>
              <button onClick={() => setBilling('annual')} style={{ flex: 1, padding: '12px 16px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: 14, background: billing === 'annual' ? (isDark ? '#ffffff' : '#111111') : 'transparent', color: billing === 'annual' ? (isDark ? '#000' : '#fff') : c.textMuted }}>
                {t('premiumPage.annual')} <span style={{ color: gold, fontSize: 12 }}>· {t('premiumPage.annualBadge')}</span>
              </button>
            </div>

            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '2px', textTransform: 'uppercase', color: c.textSoft, marginBottom: 16 }}>{isMonthly ? t('premiumPage.subscriptionMonthly') : t('premiumPage.subscriptionAnnual')}</div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 52, fontWeight: 900, letterSpacing: '-0.03em', color: gold }}>{isMonthly ? t('premiumPage.priceMonthly') : t('premiumPage.priceAnnual')}</span>
              <span style={{ fontSize: 16, color: c.textMuted, fontWeight: 600 }}>/ {isMonthly ? t('premiumPage.perMonth') : t('premiumPage.perYear')}</span>
            </div>
            <div style={{ fontSize: 14, color: c.textMuted, marginBottom: 32 }}>{isMonthly ? t('premiumPage.monthlyNote') : t('premiumPage.annualNote')}</div>

            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 32px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {CHECKLIST.map((item) => (
                <li key={item.key} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14.5, color: c.textMain }}>
                  <span style={{ color: gold, fontWeight: 900, flexShrink: 0 }}>✓</span>
                  {item.mailto ? (
                    <a href="mailto:djcontrolradiotv1@gmail.com" style={{ color: c.textMain, textDecoration: 'underline' }}>{t(item.key)}</a>
                  ) : (
                    t(item.key)
                  )}
                </li>
              ))}
            </ul>

            {isPremium ? (
              <Link to="/settings" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', padding: '16px 32px', background: isDark ? '#ffffff' : '#111111', color: isDark ? '#000' : '#fff', borderRadius: 12, fontWeight: 800, fontSize: 15, textDecoration: 'none', transition: 'transform 0.2s' }} onMouseEnter={(e) => (e.currentTarget as HTMLAnchorElement).style.transform = 'scale(1.02)'} onMouseLeave={(e) => (e.currentTarget as HTMLAnchorElement).style.transform = 'scale(1)'}>
                {t('premiumPage.alreadyPremium')}
              </Link>
            ) : user ? (
              <PayPalButton planId={isMonthly ? 'P-5T253771V6341401MNMGI4JY' : 'P-8LV43296D74509202NMGI4JY'} planLabel={isMonthly ? 'mensuel' : 'annuel'} />
            ) : (
              <Link to="/auth" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', padding: '16px 32px', background: isDark ? '#ffffff' : '#111111', color: isDark ? '#000' : '#fff', borderRadius: 12, fontWeight: 800, fontSize: 15, textDecoration: 'none', transition: 'transform 0.2s' }} onMouseEnter={(e) => (e.currentTarget as HTMLAnchorElement).style.transform = 'scale(1.02)'} onMouseLeave={(e) => (e.currentTarget as HTMLAnchorElement).style.transform = 'scale(1)'}>
                {t('premiumPage.createAccount')}
              </Link>
            )}

            <div style={{ fontSize: 12, color: c.textSoft, marginTop: 20 }}>{t('premiumPage.securePayment')}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
