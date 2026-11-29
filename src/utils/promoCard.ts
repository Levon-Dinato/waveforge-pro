// src/utils/promoCard.ts
// Générateur de cartes promo haute résolution (canvas 1080px) — plusieurs designs.

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, fontSize: number): string[] {
  ctx.font = `800 ${fontSize}px Inter, sans-serif`;
  const words = (text || '').split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export type PromoDesign = 'cover' | 'split' | 'minimal' | 'accent';

export interface PromoCardOptions {
  coverUrl: string;
  title: string;
  artist: string;
  format: 'square' | 'story';
  template: 'dark' | 'light';
  design: PromoDesign;
  releaseDate?: string;
  badge?: boolean;
}

export async function generatePromoCard(opts: PromoCardOptions): Promise<string> {
  const w = 1080;
  const h = opts.format === 'story' ? 1920 : 1080;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas non supporté');

  const isDark = opts.template === 'dark';
  const bg = isDark ? '#0a0a0a' : '#f5f5f7';
  const fg = isDark ? '#ffffff' : '#111111';
  const muted = isDark ? '#bbbbbb' : '#555555';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  let cover: HTMLImageElement | null = null;
  if (opts.coverUrl) {
    try { cover = await loadImage(opts.coverUrl); } catch { cover = null; }
  }

  const pad = 90;
  let textBase = h - pad - 90;
  let centerText = false;

  if (opts.design === 'cover') {
    // Plein fond + dégradé
    if (cover) {
      const scale = Math.max(w / cover.width, h / cover.height);
      const cw = cover.width * scale;
      const ch = cover.height * scale;
      ctx.drawImage(cover, (w - cw) / 2, (h - ch) / 2, cw, ch);
      const grad = ctx.createLinearGradient(0, h * 0.3, 0, h);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, isDark ? 'rgba(0,0,0,0.92)' : 'rgba(255,255,255,0.94)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (opts.design === 'split') {
    // Image en haut, texte en dessous
    const coverH = opts.format === 'story' ? Math.round(h * 0.55) : Math.round(h * 0.6);
    if (cover) {
      const scale = Math.max(w / cover.width, coverH / cover.height);
      const cw = cover.width * scale;
      const ch = cover.height * scale;
      ctx.drawImage(cover, (w - cw) / 2, (coverH - ch) / 2, cw, ch);
    }
    textBase = coverH + 60;
  } else if (opts.design === 'minimal') {
    // Cover ronde centrée + texte centré
    const d = opts.format === 'story' ? w * 0.72 : w * 0.62;
    const cx = w / 2;
    const cy = opts.format === 'story' ? h * 0.30 : h * 0.38;
    if (cover) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      const scale = Math.max(d / cover.width, d / cover.height);
      const cw = cover.width * scale;
      const ch = cover.height * scale;
      ctx.drawImage(cover, cx - cw / 2, cy - ch / 2, cw, ch);
      ctx.restore();
      ctx.strokeStyle = '#94c748';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    centerText = true;
    textBase = cy + d / 2 + 90;
  } else if (opts.design === 'accent') {
    // Halo vert + cover carrée arrondie
    ctx.save();
    ctx.globalAlpha = 0.18;
    const grad = ctx.createRadialGradient(w * 0.7, h * 0.25, 0, w * 0.7, h * 0.25, w * 0.6);
    grad.addColorStop(0, '#94c748');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    const side = opts.format === 'story' ? w * 0.72 : w * 0.55;
    const cx = w / 2;
    const cy = opts.format === 'story' ? h * 0.30 : h * 0.38;
    if (cover) {
      const r = 28;
      ctx.save();
      roundRect(ctx, cx - side / 2, cy - side / 2, side, side, r);
      ctx.clip();
      const scale = Math.max(side / cover.width, side / cover.height);
      const cw = cover.width * scale;
      const ch = cover.height * scale;
      ctx.drawImage(cover, cx - cw / 2, cy - ch / 2, cw, ch);
      ctx.restore();
      ctx.strokeStyle = '#94c748';
      ctx.lineWidth = 4;
      roundRect(ctx, cx - side / 2, cy - side / 2, side, side, r);
      ctx.stroke();
    }
    textBase = cy + side / 2 + 90;
  }

  // Badge NOUVEAUTÉ
  if (opts.badge) {
    ctx.fillStyle = '#94c748';
    roundRect(ctx, 40, 40, 300, 72, 16);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.font = '800 36px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NOUVEAUTÉ', 190, 88);
    ctx.textAlign = 'left';
  }

  // Texte
  const maxW = w - pad * 2;
  if (centerText) {
    ctx.textAlign = 'center';
    const titleLines = wrapText(ctx, opts.title || 'Titre du son', maxW, 76);
    ctx.fillStyle = fg;
    ctx.font = '800 76px Inter, sans-serif';
    let y = textBase;
    for (const line of titleLines) {
      ctx.fillText(line, w / 2, y);
      y += 88;
    }
    ctx.fillStyle = '#94c748';
    ctx.font = '700 48px Inter, sans-serif';
    ctx.fillText(opts.artist || 'Artiste', w / 2, y);
    y += 64;
    if (opts.releaseDate) {
      ctx.fillStyle = muted;
      ctx.font = '600 36px Inter, sans-serif';
      ctx.fillText('Sortie : ' + opts.releaseDate, w / 2, y);
      y += 56;
    }
    ctx.fillStyle = muted;
    ctx.font = '700 32px Inter, sans-serif';
    ctx.fillText('ELEKTRAQ', w / 2, h - 48);
  } else {
    ctx.textAlign = 'left';
    const titleLines = wrapText(ctx, opts.title || 'Titre du son', maxW, 76);
    ctx.fillStyle = fg;
    ctx.font = '800 76px Inter, sans-serif';
    let y = textBase;
    for (const line of titleLines) {
      ctx.fillText(line, pad, y);
      y += 88;
    }
    ctx.fillStyle = '#94c748';
    ctx.font = '700 48px Inter, sans-serif';
    ctx.fillText(opts.artist || 'Artiste', pad, y);
    y += 64;
    if (opts.releaseDate) {
      ctx.fillStyle = muted;
      ctx.font = '600 36px Inter, sans-serif';
      ctx.fillText('Sortie : ' + opts.releaseDate, pad, y);
      y += 56;
    }
    ctx.fillStyle = muted;
    ctx.font = '700 32px Inter, sans-serif';
    ctx.fillText('ELEKTRAQ', pad, h - 48);
  }

  return canvas.toDataURL('image/png');
}
