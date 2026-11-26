export interface ShareCardPayload {
  title: string;
  subtitle?: string;
  body: string;
  footerMeta?: string;
  vnLaw?: string;
  grade?: string;
  costLabel?: string;
  badgeText?: string;
  theme?: 'light' | 'forest';
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        // Consume remaining words on the last line and truncate cleanly with ellipsis
        const rest = words.slice(i + 1).join(' ');
        let last = rest ? `${current} ${rest}` : current;
        while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 8) {
          last = last.slice(0, last.lastIndexOf(' ') > 0 ? last.lastIndexOf(' ') : last.length - 1);
        }
        lines.push(rest || ctx.measureText(current).width > maxWidth ? `${last}…` : last);
        return lines;
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderShareCardCanvas(
  canvas: HTMLCanvasElement,
  payload: ShareCardPayload
): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {}
  }

  const W = 1080;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isForest = payload.theme === 'forest';
  const palette = isForest
    ? {
        bg: '#13352B',
        surface: '#194236',
        border: 'rgba(246, 244, 239, 0.20)',
        borderStrong: 'rgba(246, 244, 239, 0.34)',
        ink: '#F6F4EF',
        inkSecondary: '#D6DFDA',
        inkMuted: '#9FB5AC',
        accent: '#6EE7B7',
        pillBg: 'rgba(110, 231, 183, 0.16)',
        pillText: '#6EE7B7',
        lawBg: 'rgba(246, 244, 239, 0.08)',
      }
    : {
        bg: '#F6F4EF',
        surface: '#FDFCF9',
        border: 'rgba(22, 24, 23, 0.12)',
        borderStrong: 'rgba(27, 77, 62, 0.28)',
        ink: '#161817',
        inkSecondary: '#3E4340',
        inkMuted: '#5C635F',
        accent: '#1B4D3E',
        pillBg: 'rgba(27, 77, 62, 0.10)',
        pillText: '#1B4D3E',
        lawBg: 'rgba(27, 77, 62, 0.06)',
      };

  // Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Inner editorial paper frame
  const pad = 48;
  drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 28);
  ctx.fillStyle = palette.surface;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  // Subtle top accent rule inside card
  const innerX = 104;
  const innerW = W - innerX * 2;
  let y = 118;

  // Header brand + meta line
  ctx.fillStyle = palette.accent;
  ctx.font = '600 24px "JetBrains Mono", ui-monospace, monospace';
  const topLabel = (payload.subtitle || 'CẨM NANG SỐNG ĐÁNG GIÁ').toUpperCase();
  ctx.fillText(topLabel, innerX, y);

  y += 28;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, y);
  ctx.lineTo(W - innerX, y);
  ctx.stroke();

  // Pills row (Grade + Cost / Badge)
  y += 42;
  const pills: string[] = [];
  if (payload.badgeText) pills.push(payload.badgeText);
  if (payload.grade) pills.push(`BẰNG CHỨNG HẠNG ${payload.grade}`);
  if (payload.costLabel) pills.push(payload.costLabel.toUpperCase());

  let pillX = innerX;
  ctx.font = '600 21px "JetBrains Mono", ui-monospace, monospace';
  for (const label of pills.slice(0, 3)) {
    const tw = ctx.measureText(label).width;
    const pw = tw + 34;
    const ph = 42;
    if (pillX + pw > W - innerX) break;
    drawRoundedRect(ctx, pillX, y, pw, ph, 10);
    ctx.fillStyle = palette.pillBg;
    ctx.fill();
    ctx.fillStyle = palette.pillText;
    ctx.fillText(label, pillX + 17, y + 28);
    pillX += pw + 14;
  }

  if (pills.length > 0) y += 84;
  else y += 22;

  // Main Headline (Newsreader serif)
  ctx.fillStyle = palette.ink;
  ctx.font = '600 54px "Newsreader", Georgia, serif';
  const titleLines = wrapTextLines(ctx, payload.title, innerW, 4);
  for (const line of titleLines) {
    ctx.fillText(line, innerX, y + 48);
    y += 68;
  }

  y += 30;

  // Body summary
  ctx.fillStyle = palette.inkSecondary;
  ctx.font = '400 33px "Be Vietnam Pro", system-ui, sans-serif';
  const maxBodyLines = payload.vnLaw ? 7 : 10;
  const bodyLines = wrapTextLines(ctx, payload.body, innerW, maxBodyLines);
  for (const line of bodyLines) {
    ctx.fillText(line, innerX, y + 32);
    y += 50;
  }

  // Optional VN Law callout box
  if (payload.vnLaw) {
    y += 28;
    ctx.font = '400 26px "Be Vietnam Pro", system-ui, sans-serif';
    const lawLines = wrapTextLines(ctx, payload.vnLaw, innerW - 56, 4);
    const boxH = 74 + lawLines.length * 38;
    const boxY = Math.min(y, H - pad - 150 - boxH);
    drawRoundedRect(ctx, innerX, boxY, innerW, boxH, 16);
    ctx.fillStyle = palette.lawBg;
    ctx.fill();
    ctx.strokeStyle = palette.borderStrong;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText('PHÁP LUẬT VIỆT NAM', innerX + 28, boxY + 40);

    ctx.fillStyle = palette.ink;
    ctx.font = '400 26px "Be Vietnam Pro", system-ui, sans-serif';
    let ly = boxY + 80;
    for (const lLine of lawLines) {
      ctx.fillText(lLine, innerX + 28, ly);
      ly += 38;
    }
  }

  // Footer attribution strip
  const footerLineY = H - pad - 96;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, footerLineY);
  ctx.lineTo(W - innerX, footerLineY);
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.font = '600 25px "Newsreader", Georgia, serif';
  ctx.fillText('Sống Đáng Giá', innerX, footerLineY + 46);

  ctx.fillStyle = palette.inkMuted;
  ctx.font = '500 21px "JetBrains Mono", ui-monospace, monospace';
  const rightMeta = payload.footerMeta || 'life.githsoft.com · CC BY 4.0';
  const rightW = ctx.measureText(rightMeta).width;
  ctx.fillText(rightMeta, W - innerX - rightW, footerLineY + 46);
}
