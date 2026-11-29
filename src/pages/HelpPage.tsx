// src/pages/HelpPage.tsx
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../contexts/ThemeContext';

interface SectionInfo {
  id: string;
  titleKey: string;
}

const SECTIONS: SectionInfo[] = [
  { id: 'intro', titleKey: 'helpPage.sections.intro' },
  { id: 'uploader', titleKey: 'helpPage.sections.uploader' },
  { id: 'ecouter', titleKey: 'helpPage.sections.ecouter' },
  { id: 'partager', titleKey: 'helpPage.sections.partager' },
  { id: 'profil', titleKey: 'helpPage.sections.profil' },
  { id: 'premium', titleKey: 'helpPage.sections.premium' },
  { id: 'regles', titleKey: 'helpPage.sections.regles' },
  { id: 'aide', titleKey: 'helpPage.sections.aide' },
];

interface ThemeColors {
  bg: string;
  panelBg: string;
  calloutBg: string;
  border: string;
  borderHover: string;
  textMain: string;
  textMuted: string;
  textLight: string;
  activeBg: string;
  activeBorder: string;
  activeText: string;
  accent: string;
}

export const HelpPage: React.FC = () => {
  const { t } = useTranslation();
  const [activeSection, setActiveSection] = useState<string>('intro');
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const colors: ThemeColors = {
    bg: isDark ? '#0a0a0a' : '#f5f5f7',
    panelBg: isDark ? '#121212' : '#ffffff',
    calloutBg: isDark ? '#0a0a0a' : '#f9fafb',
    border: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
    borderHover: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.2)',
    textMain: isDark ? '#ffffff' : '#1a1a1a',
    textMuted: isDark ? '#a1a1aa' : '#666666',
    textLight: isDark ? '#d4d4d8' : '#444444',
    activeBg: 'rgba(148, 199, 72, 0.12)',
    activeBorder: 'rgba(148, 199, 72, 0.4)',
    activeText: '#94c748',
    accent: '#94c748',
  };

  const scrollTo = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  return (
    <div style={{ 
      padding: '40px 20px', 
      display: 'flex',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 40, 
      background: colors.bg,
      minHeight: '100vh', 
      fontFamily: 'Inter, sans-serif', 
      color: colors.textMain,
      maxWidth: 1200,
      margin: '0 auto',
      transition: 'background 0.3s ease, color 0.3s ease'
    }}>
      
      {/* === SIDEBAR SOMMAIRE (Sticky sur Desktop) === */}
      <div style={{ 
        flex: '0 0 280px', 
        position: 'sticky', 
        top: 40, 
        height: 'fit-content',
        display: 'flex',
        flexDirection: 'column',
        gap: 8
      }}>
        <div style={{ fontSize: 12, color: colors.textMuted, marginBottom: 8, letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 700 }}>
          {t('helpPage.summaryLabel')}
        </div>
        {SECTIONS.map((section, i) => {
          const isActive = activeSection === section.id;
          return (
            <button
              key={section.id}
              onClick={() => scrollTo(section.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '14px 16px',
                background: isActive ? colors.activeBg : 'transparent',
                border: `1px solid ${isActive ? colors.activeBorder : 'transparent'}`,
                borderRadius: 8,
                color: isActive ? colors.activeText : colors.textMuted,
                cursor: 'pointer',
                fontSize: 14,
                textAlign: 'left',
                transition: 'all 0.2s ease',
                fontWeight: isActive ? 700 : 500,
              }}
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.background = colors.calloutBg;
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.background = 'transparent';
              }}
            >
              <span style={{ fontSize: 12, opacity: 0.5, fontWeight: 800 }}>0{i + 1}</span>
              <span style={{ flex: 1 }}>{t(section.titleKey)}</span>
            </button>
          );
        })}
      </div>

      {/* === CONTENU PRINCIPAL === */}
      <div style={{ flex: 1, minWidth: 300, display: 'flex', flexDirection: 'column', gap: 32 }}>
        
        {/* HEADER */}
        <div style={{ background: colors.panelBg, border: `1px solid ${colors.border}`, borderRadius: 16, padding: 40 }}>
          <h1 style={{ fontSize: 32, fontWeight: 900, margin: '0 0 12px 0', color: colors.textMain, letterSpacing: '-0.03em' }}>
            {t('helpPage.headerTitle')}
          </h1>
          <p style={{ color: colors.textMuted, fontSize: 16, margin: 0, lineHeight: 1.6 }}>
            {t('helpPage.headerSub')}
          </p>
        </div>

        {/* SECTIONS */}
        <Section id="intro" title={t('helpPage.sections.intro')} colors={colors}>
          <p>
            <strong>ELEKTRAQ</strong> {t('helpPage.introP1')}
          </p>
          <ul>
            <li>{t('helpPage.introLi1')}</li>
            <li>{t('helpPage.introLi2')}</li>
            <li>{t('helpPage.introLi3')}</li>
            <li>{t('helpPage.introLi4')}</li>
            <li>{t('helpPage.introLi5')}</li>
          </ul>
          <Callout title={t('helpPage.introCalloutTitle')} colors={colors}>
            {t('helpPage.introCalloutText')}
          </Callout>
        </Section>

        <Section id="uploader" title={t('helpPage.sections.uploader')} colors={colors}>
          <p>{t('helpPage.uploaderP')}</p>
          
          <Step number={1} title={t('helpPage.step1Title')} items={[t('helpPage.step1Item1'), t('helpPage.step1Item2')]} colors={colors} />
          
          <Step number={2} title={t('helpPage.step2Title')} items={[t('helpPage.step2Item1'), t('helpPage.step2Item2')]} colors={colors} />
          
          <Step number={3} title={t('helpPage.step3Title')} items={[t('helpPage.step3Item1'), t('helpPage.step3Item2'), t('helpPage.step3Item3')]} colors={colors} />
          
          <Step number={4} title={t('helpPage.step4Title')} items={[t('helpPage.step4Item1')]} colors={colors} />
        </Section>

        <Section id="ecouter" title={t('helpPage.sections.ecouter')} colors={colors}>
          <p>{t('helpPage.ecouterP')}</p>

          <FeatureGrid>
            <Feature icon="▶" title={t('helpPage.featPlayTitle')} description={t('helpPage.featPlayDesc')} colors={colors} />
            <Feature icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>} title={t('helpPage.featPlayerTitle')} description={t('helpPage.featPlayerDesc')} colors={colors} />
            <Feature icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>} title={t('helpPage.featLikeTitle')} description={t('helpPage.featLikeDesc')} colors={colors} />
            <Feature icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>} title={t('helpPage.featDownloadTitle')} description={t('helpPage.featDownloadDesc')} colors={colors} />
          </FeatureGrid>

          <Callout title={t('helpPage.ecouterCalloutTitle')} colors={colors}>
            {t('helpPage.ecouterCalloutText')}
          </Callout>
        </Section>

        <Section id="partager" title={t('helpPage.sections.partager')} colors={colors}>
          <p>{t('helpPage.partagerP')}</p>
          <ul>
            <li>{t('helpPage.partagerLi1')}</li>
            <li>{t('helpPage.partagerLi2')}</li>
            <li>{t('helpPage.partagerLi3')} <code>elektraq.dj/premium/ton-pseudo</code>.</li>
          </ul>
        </Section>

        <Section id="profil" title={t('helpPage.sections.profil')} colors={colors}>
          <p>{t('helpPage.profilP')}</p>
          <ul>
            <li>{t('helpPage.profilLi1')}</li>
            <li>{t('helpPage.profilLi2')}</li>
            <li>{t('helpPage.profilLi3')}</li>
            <li>{t('helpPage.profilLi4')}</li>
          </ul>
        </Section>

        <Section id="premium" title={t('helpPage.sections.premium')} colors={colors}>
          <p>{t('helpPage.premiumP')}</p>
          <FeatureGrid>
            <Feature icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>} title={t('helpPage.premiumStatTitle')} description={t('helpPage.premiumStatDesc')} colors={colors} />
            <Feature icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>} title={t('helpPage.premiumLinkTitle')} description={t('helpPage.premiumLinkDesc')} colors={colors} />
            <Feature icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>} title={t('helpPage.premiumCardTitle')} description={t('helpPage.premiumCardDesc')} colors={colors} />
            <Feature icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>} title={t('helpPage.premiumPitchTitle')} description={t('helpPage.premiumPitchDesc')} colors={colors} />
          </FeatureGrid>
          <Callout title={t('helpPage.premiumCalloutTitle')} colors={colors}>
            {t('helpPage.premiumCalloutText')}
          </Callout>
        </Section>

        <Section id="regles" title={t('helpPage.sections.regles')} colors={colors}>
          <Mistake problem={t('helpPage.rule1Problem')} solution={t('helpPage.rule1Solution')} colors={colors} />
          <Mistake problem={t('helpPage.rule2Problem')} solution={t('helpPage.rule2Solution')} colors={colors} />
          <Mistake problem={t('helpPage.rule3Problem')} solution={t('helpPage.rule3Solution')} colors={colors} />
        </Section>

        <Section id="aide" title={t('helpPage.sections.aide')} colors={colors}>
          <div style={{ display: 'grid', gap: 20 }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 700, color: colors.textMain, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg> {t('helpPage.supportTitle')}</div>
              <p style={{ margin: 0, fontSize: 14, color: colors.textMuted }}>
                {t('helpPage.supportText')}<br/>
                <strong>djcontrolradiotv1@gmail.com</strong>
              </p>
            </div>
          </div>
        </Section>

      </div>

      {/* ✅ RESPONSIVE STYLES POUR MOBILE */}
      <style>{`
        @media (max-width: 768px) {
          .help-container { flex-direction: column; }
          .help-sidebar { position: static !important; flex: none !important; flex-direction: row !important; overflow-x: auto; padding-bottom: 12px; }
          .help-sidebar button { white-space: nowrap; }
        }
      `}</style>
    </div>
  );
};

/* ============================================================
   SOUS-COMPOSANTS
   ============================================================ */

const Section: React.FC<{ id: string; title: string; children: React.ReactNode; colors: ThemeColors }> = ({ id, title, children, colors }) => (
  <div 
    id={id} 
    style={{ 
      background: colors.panelBg,
      border: `1px solid ${colors.border}`,
      borderRadius: 16, 
      padding: '32px',
      scrollMarginTop: 100,
      boxShadow: '0 4px 20px rgba(0,0,0,0.02)'
    }}
  >
    <h2 style={{ margin: '0 0 24px 0', fontSize: 22, fontWeight: 800, color: colors.textMain, letterSpacing: '-0.02em' }}>
      {title}
    </h2>
    <div style={{ fontSize: 15, lineHeight: 1.7, color: colors.textMuted }}>
      {children}
      <style>{`
        #${id} ul { padding-left: 20px; margin: 12px 0; }
        #${id} li { margin: 8px 0; }
        #${id} strong { color: ${colors.textMain}; }
        #${id} p { margin: 12px 0; }
      `}</style>
    </div>
  </div>
);

const Callout: React.FC<{ title: string; children: React.ReactNode; colors: ThemeColors }> = ({ title, children, colors }) => (
  <div style={{ margin: '24px 0', padding: 20, background: colors.calloutBg, border: `1px solid ${colors.border}`, borderLeft: `4px solid ${colors.accent}`, borderRadius: '0 8px 8px 0' }}>
    <div style={{ fontSize: 14, fontWeight: 800, color: colors.textMain, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ color: colors.accent, display: 'inline-flex' }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z"/></svg></span> {title}
    </div>
    <div style={{ fontSize: 14, color: colors.textMuted, lineHeight: 1.6 }}>{children}</div>
  </div>
);

const FeatureGrid: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, margin: '24px 0' }}>
    {children}
  </div>
);

const Feature: React.FC<{ icon: React.ReactNode; title: string; description: string; colors: ThemeColors }> = ({ icon, title, description, colors }) => (
  <div style={{ padding: 20, background: colors.calloutBg, border: `1px solid ${colors.border}`, borderRadius: 12 }}>
    <div style={{ fontSize: 28, marginBottom: 12 }}>{icon}</div>
    <div style={{ fontSize: 15, fontWeight: 800, color: colors.textMain, marginBottom: 6 }}>{title}</div>
    <div style={{ fontSize: 13, color: colors.textMuted, lineHeight: 1.5 }}>{description}</div>
  </div>
);

const Step: React.FC<{ number: number; title: string; items: string[]; colors: ThemeColors }> = ({ number, title, items, colors }) => (
  <div style={{ marginBottom: 24, paddingLeft: 32, position: 'relative' }}>
    <div style={{ position: 'absolute', left: 11, top: 28, bottom: -24, width: 2, background: colors.border }} />
    
    <div style={{ 
      position: 'absolute', left: 0, top: 0, 
      width: 24, height: 24, borderRadius: '50%', 
      background: colors.activeBg,
      border: `1px solid ${colors.accent}`,
      color: colors.accent,
      fontSize: 12, fontWeight: 800, 
      display: 'flex', alignItems: 'center', justifyContent: 'center' 
    }}>
      {number}
    </div>
    
    <div style={{ fontSize: 16, fontWeight: 800, color: colors.textMain, marginBottom: 8, paddingTop: 2 }}>{title}</div>
    
    <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14, color: colors.textMuted, lineHeight: 1.6 }}>
      {items.map((item, i) => (<li key={i}>{item}</li>))}
    </ul>
  </div>
);

const Mistake: React.FC<{ problem: string; solution: string; colors: ThemeColors }> = ({ problem, solution, colors }) => (
  <div style={{ marginBottom: 16, padding: 20, background: colors.calloutBg, border: `1px solid ${colors.border}`, borderRadius: 12 }}>
    <div style={{ display: 'flex', gap: 12, marginBottom: 12, alignItems: 'flex-start' }}>
      <span style={{ color: '#b0b0b0', fontWeight: 900, fontSize: 16, marginTop: 1 }}>✕</span>
      <span style={{ fontSize: 15, color: colors.textMain, fontWeight: 700 }}>{problem}</span>
    </div>
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <span style={{ color: '#94c748', fontWeight: 900, fontSize: 16, marginTop: 1 }}>✓</span>
      <span style={{ fontSize: 14, color: colors.textMuted, lineHeight: 1.6 }}>{solution}</span>
    </div>
  </div>
);
