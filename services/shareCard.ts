import { HistoryRecord } from './history';

const CARD_WIDTH = 1080;
const MIN_CARD_HEIGHT = 1300;
const MAX_CARD_HEIGHT = 2000;
const PAD = 72;
const CONTENT_WIDTH = CARD_WIDTH - PAD * 2;

const BODY_FONT_SIZE = 30;
const BODY_LINE_HEIGHT = 44;

/**
 * JPEG, not PNG: the gradient + starfield compresses terribly as PNG (~1.6 MB),
 * while q0.92 lands around 250 KB with the text still crisp at 1080px wide.
 */
const SHARE_JPEG_QUALITY = 0.92;

const FONT_SANS = '"Lato", "Helvetica Neue", system-ui, sans-serif';
const FONT_SERIF = '"Cinzel", "Times New Roman", serif';

const COLORS = {
  bgTop: '#0b1020',
  bgBottom: '#241a44',
  gold: '#f7d9a8',
  goldSoft: '#e0b878',
  indigo: '#c7d2fe',
  white: '#ffffff',
  muted: '#9aa5d0',
  hairline: 'rgba(199, 210, 254, 0.18)',
  ring: 'rgba(247, 217, 168, 0.45)',
};

const loadImageFromUrl = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image'));
    img.src = src;
  });

/** Shorten text until it fits, always ending with an ellipsis (content follows by definition). */
function truncateLine(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  const ellipsis = '…';
  if (ctx.measureText(text + ellipsis).width <= maxWidth) return text + ellipsis;

  let result = text;
  while (result.length > 1 && ctx.measureText(result + ellipsis).width > maxWidth) {
    result = result.slice(0, -1);
  }

  // Back off to a word boundary when the cut landed mid-word. CJK has no spaces,
  // so lastIndexOf returns -1 and the character-level cut stands.
  const lastSpace = result.lastIndexOf(' ');
  if (lastSpace > result.length * 0.6) {
    result = result.slice(0, lastSpace);
  }

  return result + ellipsis;
}

/**
 * Greedy wrap that works for Latin words and CJK alike. Whitespace is kept as
 * its own token — dropping it glues words together ("month,which").
 */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const tokens =
    text
      .replace(/\s+/g, ' ')
      .match(/\s+|[\u4e00-\u9fff\u3040-\u30ff]|[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*|[^\s]/g) ?? [];

  const lines: string[] = [];
  let current = '';

  for (const token of tokens) {
    if (!current) {
      // Never open a line with a space.
      current = token.trimStart();
      continue;
    }
    if (ctx.measureText(current + token).width > maxWidth) {
      lines.push(current.trimEnd());
      current = token.trimStart();
    } else {
      current += token;
    }
  }
  if (current.trim()) lines.push(current.trimEnd());
  return lines;
}

function clampLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  maxLines: number,
  maxWidth: number
): string[] {
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = truncateLine(ctx, kept[maxLines - 1], maxWidth);
  return kept;
}

/** Deterministic PRNG so the same record always renders the same starfield. */
function seededRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) % 2147483647;
  }
  return hash || 7;
}

function drawBackground(ctx: CanvasRenderingContext2D, seed: string, height: number): void {
  const gradient = ctx.createLinearGradient(0, 0, CARD_WIDTH, height);
  gradient.addColorStop(0, COLORS.bgTop);
  gradient.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_WIDTH, height);

  const random = seededRandom(hashString(seed));
  for (let i = 0; i < 90; i++) {
    const x = random() * CARD_WIDTH;
    const y = random() * height;
    const radius = 0.8 + random() * 2.2;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.08 + random() * 0.35})`;
    ctx.fill();
  }
}

/** Aura thumbnails pre-loaded per record so the drawing pass stays synchronous. */
const imageCache = new Map<string, HTMLImageElement>();

function drawAuraCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  record: HistoryRecord
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  const cached = record.auraThumb ? imageCache.get(record.id) : undefined;
  if (cached) {
    const scale = Math.max((radius * 2) / cached.naturalWidth, (radius * 2) / cached.naturalHeight);
    const width = cached.naturalWidth * scale;
    const height = cached.naturalHeight * scale;
    ctx.drawImage(cached, cx - width / 2, cy - height / 2, width, height);
  } else {
    const hex = record.result.personalityColor.hexCode || '#7f77dd';
    const glow = ctx.createRadialGradient(cx - radius * 0.2, cy - radius * 0.25, 8, cx, cy, radius);
    try {
      glow.addColorStop(0, hex);
    } catch {
      glow.addColorStop(0, '#7f77dd');
    }
    glow.addColorStop(1, 'rgba(12, 16, 32, 0.95)');
    ctx.fillStyle = glow;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.ring;
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawHeader(ctx: CanvasRenderingContext2D): void {
  ctx.font = `600 23px ${FONT_SANS}`;
  ctx.fillStyle = 'rgba(199, 210, 254, 0.55)';
  ctx.fillText('ZI WEI MYSTIC   ·   DESTINY REPORT', PAD, 108);

  ctx.beginPath();
  ctx.moveTo(PAD, 148);
  ctx.lineTo(CARD_WIDTH - PAD, 148);
  ctx.strokeStyle = COLORS.hairline;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawProfile(ctx: CanvasRenderingContext2D, record: HistoryRecord): number {
  const avatarRadius = 110;
  const avatarCx = PAD + avatarRadius;
  const avatarCy = 300;

  drawAuraCircle(ctx, avatarCx, avatarCy, avatarRadius, record);

  const textX = avatarCx + avatarRadius + 48;
  const textWidth = CARD_WIDTH - PAD - textX;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.font = `700 56px ${FONT_SERIF}`;
  ctx.fillStyle = COLORS.gold;
  const name = record.input.name || 'Unknown Seeker';
  ctx.fillText(ctx.measureText(name).width > textWidth ? truncateLine(ctx, name, textWidth) : name, textX, 272);

  ctx.font = `400 26px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.muted;
  const birthLine = [record.input.birthDate, record.input.birthTime, record.input.zodiac]
    .filter(Boolean)
    .join('  ·  ');
  const birthFits = ctx.measureText(birthLine).width <= textWidth;
  ctx.fillText(birthFits ? birthLine : truncateLine(ctx, birthLine, textWidth), textX, 322);

  const color = record.result.personalityColor;
  ctx.font = `600 26px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.indigo;
  ctx.fillText(color.colorName, textX, 372);
  const nameWidth = ctx.measureText(color.colorName).width;

  ctx.font = `400 22px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(`  ${color.hexCode}`, textX + nameWidth, 372);

  return 470;
}

function drawSection(
  ctx: CanvasRenderingContext2D,
  label: string,
  body: string,
  startY: number,
  maxLines: number
): number {
  let y = startY;

  ctx.font = `600 21px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.goldSoft;
  ctx.fillText(label, PAD, y);
  y += 44;

  ctx.font = `400 ${BODY_FONT_SIZE}px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.indigo;
  for (const line of clampLines(ctx, wrapText(ctx, body || '—', CONTENT_WIDTH), maxLines, CONTENT_WIDTH)) {
    ctx.fillText(line, PAD, y);
    y += BODY_LINE_HEIGHT;
  }

  return y + 30;
}

function drawMilestones(
  ctx: CanvasRenderingContext2D,
  milestones: HistoryRecord['result']['futureMilestones'],
  startY: number
): number {
  let y = startY;

  ctx.font = `600 21px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.goldSoft;
  ctx.fillText('FUTURE MILESTONES', PAD, y);
  y += 52;

  for (const milestone of milestones.slice(0, 3)) {
    ctx.beginPath();
    ctx.arc(PAD + 7, y - 9, 6, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.gold;
    ctx.fill();

    ctx.font = `600 27px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(milestone.year, PAD + 32, y);
    const yearWidth = ctx.measureText(milestone.year).width;

    ctx.font = `500 29px ${FONT_SERIF}`;
    ctx.fillStyle = COLORS.white;
    const eventWidth = CONTENT_WIDTH - yearWidth - 50;
    const event = milestone.event || '';
    ctx.fillText(
      ctx.measureText(event).width > eventWidth ? truncateLine(ctx, event, eventWidth) : event,
      PAD + 32 + yearWidth + 18,
      y
    );

    y += 40;

    ctx.font = `400 24px ${FONT_SANS}`;
    ctx.fillStyle = COLORS.muted;
    const descWidth = CONTENT_WIDTH - 32;
    const [desc] = clampLines(ctx, wrapText(ctx, milestone.description || '', descWidth), 1, descWidth);
    if (desc) ctx.fillText(desc, PAD + 32, y);

    y += 34;
  }

  return y;
}

function drawFooter(ctx: CanvasRenderingContext2D, record: HistoryRecord, height: number): void {
  const lineY = height - 140;

  ctx.beginPath();
  ctx.moveTo(PAD, lineY);
  ctx.lineTo(CARD_WIDTH - PAD, lineY);
  ctx.strokeStyle = COLORS.hairline;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Fixed format on purpose: toLocaleString would render Chinese on a zh-CN machine.
  const date = new Date(record.createdAt);
  const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;

  ctx.font = `400 21px ${FONT_SANS}`;
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.fillText('ZI WEI MYSTIC  ·  AI DESTINY REPORT', PAD, lineY + 50);

  ctx.textAlign = 'right';
  ctx.fillText(stamp, CARD_WIDTH - PAD, lineY + 50);
  ctx.textAlign = 'left';
}

/** Draws the whole card into `ctx` and returns the y where content ended. */
function drawCard(ctx: CanvasRenderingContext2D, record: HistoryRecord, height: number): number {
  drawBackground(ctx, record.id, height);
  drawHeader(ctx);

  let y = drawProfile(ctx, record);
  y = drawSection(ctx, 'THE STARS SPEAK', record.result.ziWeiSummary, y, 6);
  y = drawSection(ctx, 'CURRENT YEAR', record.result.currentYearFortune, y, 4);
  y = drawMilestones(ctx, record.result.futureMilestones, y);

  drawFooter(ctx, record, height);
  return y;
}

/**
 * Render a shareable JPEG for a single record, sized to its content.
 * Everything is drawn by hand rather than screenshotting the DOM — no extra
 * dependency, no dependence on Tailwind CDN classes resolving at export time.
 */
export async function buildShareCard(record: HistoryRecord): Promise<Blob> {
  // Web fonts load asynchronously — drawing before they resolve silently falls
  // back to Times New Roman and the card stops matching the app's type.
  // Raced against a timeout so a stalled font request can't hang the share button.
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise(resolve => setTimeout(resolve, 1500)),
    ]);
  } catch {
    /* Older browsers: draw with the fallback stack. */
  }

  // Pre-load the aura thumbnail so the drawing pass stays synchronous.
  if (record.auraThumb && !imageCache.has(record.id)) {
    try {
      imageCache.set(record.id, await loadImageFromUrl(record.auraThumb));
    } catch (error) {
      console.warn('Aura thumbnail could not be loaded, drawing a gradient instead.', error);
    }
  }

  // Pass 1: measure on a scratch canvas so the real one can be sized to content.
  const scratch = document.createElement('canvas');
  scratch.width = CARD_WIDTH;
  scratch.height = MAX_CARD_HEIGHT;
  const scratchCtx = scratch.getContext('2d');
  if (!scratchCtx) throw new Error('Canvas is unavailable in this browser.');
  const contentEnd = drawCard(scratchCtx, record, MAX_CARD_HEIGHT);

  const height = Math.min(MAX_CARD_HEIGHT, Math.max(MIN_CARD_HEIGHT, Math.ceil(contentEnd + 200)));

  // Pass 2: the real render. Same inputs, same layout — only the height differs.
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  drawCard(ctx, record, height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('Could not encode the share card.'))),
      'image/jpeg',
      SHARE_JPEG_QUALITY
    );
  });
}

/**
 * Shrink a data URL for local storage. History keeps thumbnails only —
 * a full-size aura image would eat the 5 MB localStorage quota in a few records.
 */
export async function toThumbnailDataUrl(
  dataUrl: string,
  maxEdge = 512,
  quality = 0.8
): Promise<string | null> {
  try {
    const img = await loadImageFromUrl(dataUrl);
    const longestEdge = Math.max(img.naturalWidth, img.naturalHeight) || 1;
    const scale = Math.min(1, maxEdge / longestEdge);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  } catch (error) {
    // Cross-origin URLs (the picsum fallback) taint the canvas — skip the thumb.
    console.warn('Could not build an aura thumbnail.', error);
    return null;
  }
}
