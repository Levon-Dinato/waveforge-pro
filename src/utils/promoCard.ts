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

export interface PromoCardOptions {
  coverUrl: string;
  title: string;
  artist: string;
  format: 'square' | 'story';
  template: 'dark' | 'light';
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

  // Cover en fond (mode "cover" + dégradé)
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
      // pas de cover : fond uni
    }
  }

  const pad = 90;

  // Titre (wrap)
  ctx.textAlign = 'left';
  const titleLines = wrapText(ctx, opts.title || 'Titre du son', w - pad * 2, 76);
  ctx.fillStyle = fg;
  ctx.font = '800 76px Inter, sans-serif';
  let y = h - pad - 90;
  for (const line of titleLines) {
    ctx.fillText(line, pad, y);
    y += 88;
  }

  // Artiste (accent vert)
  ctx.fillStyle = '#94c748';
  ctx.font = '700 48px Inter, sans-serif';
  ctx.fillText(opts.artist || 'Artiste', pad, y);
  y += 70;

  // Logo
  ctx.fillStyle = muted;
  ctx.font = '700 32px Inter, sans-serif';
  ctx.fillText('ELEKTRAQ', pad, h - 48);

  return canvas.toDataURL('image/png');
}
