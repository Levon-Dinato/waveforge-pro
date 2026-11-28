// src/components/PageMeta.tsx
// Composant SEO réutilisable : titre + meta description + Open Graph + identité visuelle de partage.
import React from 'react';
import { Helmet } from 'react-helmet-async';

interface PageMetaProps {
  title: string;
  description?: string;
  /** Nom du fichier image dans /public, ex: 'og-tv.jpg'. Défaut: 'og-image.jpg' */
  image?: string;
  imageWidth?: number;
  imageHeight?: number;
}

export const PageMeta: React.FC<PageMetaProps> = ({ title, description, image, imageWidth, imageHeight }) => {
  const fullTitle = title.includes('ELEKTRAQ') ? title : `${title} — ELEKTRAQ`;
  const desc = description || 'ELEKTRAQ, la plateforme gratuite où les DJs indépendants partagent leurs sons et font vibrer la communauté.';

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://dropzone-dj.vercel.app';
  const imgFile = image || 'og-image.jpg';
  const img = `${origin}/${imgFile}`;
  const w = imageWidth || 1672;
  const h = imageHeight || 941;
  const url = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={img} />
      <meta property="og:image:width" content={String(w)} />
      <meta property="og:image:height" content={String(h)} />
      {url && <meta property="og:url" content={url} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={desc} />
      <meta name="twitter:image" content={img} />
    </Helmet>
  );
};
