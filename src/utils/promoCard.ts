// src/utils/promoCard.ts
// Générateur de cartes promo haute résolution (canvas 1080px).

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

export interface PromoCardOptions {
  coverUrl: string;
  title: string;
  artist: string;
  format: 'square' | 'story';
  template: 'dark' | 'light';
  layout: 'cover' | 'top';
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

  let coverH = 0;

  if (opts.layout === 'top') {
    coverH = opts.format === 'story' ? Math.round(h * 0.55) : Math.round(h * 0.6);
    if (opts.coverUrl) {
      try {
        const img = await loadImage(opts.coverUrl);
        const scale = Math.max(w / img.width, coverH / img.height);
        const cw = img.width * scale;
        const ch = img.height * scale;
        ctx.drawImage(img, (w - cw) / 2, (coverH - ch) / 2, cw, ch);
      } catch {
        // pas de cover
      }
    }
  } else {
    // layout 'cover' : image en plein fond + dégradé
    if (opts.coverUrl) {
      try {
        const img = await loadImage(opts.coverUrl);
        const scale = Math.max(w / img.width, h / img.height);
        const cw = img.width * scale;
        const ch = img.height * scale;
        ctx.drawImage(img, (w - cw) / 2, (h - ch) / 2, cw, ch);

        const grad = ctx.createLinearGradient(0, h * 0.3, 0, h);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, isDark ? 'rgba(0,0,0,0.92)' : 'rgba(255,255,255,0.94)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      } catch {
        // pas de cover
      }
    }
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

  const pad = 90;
  const textBase = coverH > 0 ? coverH + 60 : h - pad - 90;

  // Titre
  const titleLines = wrapText(ctx, opts.title || 'Titre du son', w - pad * 2, 76);
  ctx.fillStyle = fg;
  ctx.font = '800 76px Inter, sans-serif';
  let y = textBase;
  for (const line of titleLines) {
    ctx.fillText(line, pad, y);
    y += 88;
  }

  // Artiste
  ctx.fillStyle = '#94c748';
  ctx.font = '700 48px Inter, sans-serif';
  ctx.fillText(opts.artist || 'Artiste', pad, y);
  y += 64;

  // Date de sortie
  if (opts.releaseDate) {
    ctx.fillStyle = muted;
    ctx.font = '600 36px Inter, sans-serif';
    ctx.fillText('Sortie : ' + opts.releaseDate, pad, y);
    y += 56;
  }

  // Logo
  ctx.fillStyle = muted;
  ctx.font = '700 32px Inter, sans-serif';
  ctx.fillText('ELEKTRAQ', pad, h - 48);

  return canvas.toDataURL('image/png');
}
