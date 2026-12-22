import { Animated } from './spectrum';

export type Layout = 'mirror' | 'bottom' | 'circle';
export type Shape = 'pixel' | 'solid' | 'rounded' | 'zigzag';
export type ColorMode = 'solid' | 'gradient' | 'rainbow';

export interface Look {
  layout: Layout;
  shape: Shape;
  colorMode: ColorMode;
  bar: string; // #rrggbb
  bar2: string; // gradient end colour
  bg: string;
  glow: boolean;
  caps: boolean;
  title: string;
  image?: ImageBitmap;
  imageSize: number; // 1 = whole image fits inside the frame
  imageX: number; // offset as a fraction of frame width, 0 = centred
  imageY: number; // offset as a fraction of frame height, 0 = centred
  vizSize: number; // 1 = default bar size
  vizX: number; // offset as a fraction of frame width, 0 = centred
  vizY: number; // offset as a fraction of frame height, 0 = centred
  titleFont: Font;
  titleColor: string; // #rrggbb
  titleSize: number; // 1 = default size
  titleX: number; // offset as a fraction of frame width, 0 = centred
  titleY: number; // offset as a fraction of frame height, 0 = centred
  watermark?: boolean; // free version: "Made with Pulsebar" in the corner
}

// The two pixel fonts are already loaded by the site; the rest are system fonts, so nothing new is downloaded.
export const FONTS = {
  pixel: { label: 'Pixelify', css: '"Pixelify Sans", sans-serif' },
  jersey: { label: 'Jersey', css: '"Jersey 10", sans-serif' },
  sans: { label: 'Sans', css: 'Arial, Helvetica, sans-serif' },
  serif: { label: 'Serif', css: 'Georgia, "Times New Roman", serif' },
  mono: { label: 'Mono', css: '"Courier New", Courier, monospace' },
  bold: { label: 'Impact', css: 'Impact, "Arial Black", sans-serif' },
};
export type Font = keyof typeof FONTS;

/** Canvas font string for the title at a given frame size. */
export const titleFont = (look: Look, min: number) =>
  `600 ${Math.round(min * 0.07 * look.titleSize)}px ${FONTS[look.titleFont].css}`;

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** Colour of bar b of n: one colour, a blend from `bar` to `bar2`, or a rainbow sweep. */
export function barColor(look: Look, b: number, n: number): string {
  const t = n > 1 ? b / (n - 1) : 0;
  if (look.colorMode === 'rainbow') return `hsl(${Math.round(t * 300)} 90% 60%)`;
  if (look.colorMode === 'solid') return look.bar;
  const [a, c] = [rgb(look.bar), rgb(look.bar2)];
  return `rgb(${a.map((v, i) => Math.round(v + (c[i] - v) * t)).join(' ')})`;
}

const CIRCLE_TILT = (25 * Math.PI) / 180;

let glowLayer: OffscreenCanvasRenderingContext2D | undefined;
let blurLayer: OffscreenCanvasRenderingContext2D | undefined;
const GLOW_SHRINK = 12; // how much smaller the blur layer is; bigger = wider, softer glow

/** Draws one video frame (background, title, bars, caps, watermark) on ctx's canvas, whatever its size. */
export function drawFrame(ctx: CanvasRenderingContext2D, anim: Animated | undefined, frame: number, look: Look) {
  drawScene(ctx, anim, frame, look);
  if (look.watermark) drawWatermark(ctx);
}

export const WATERMARK_FONT = `600 40px ${FONTS.pixel.css}`; // to load the font before an export

function drawWatermark(ctx: CanvasRenderingContext2D) {
  const { width, height } = ctx.canvas;
  const min = Math.min(width, height);
  const size = Math.round(min * 0.04);
  ctx.resetTransform(); // the bars leave theirs behind
  ctx.font = `600 ${size}px ${FONTS.pixel.css}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  // White with a dark edge, so it reads on any background.
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.2;
  ctx.strokeStyle = 'rgb(0 0 0 / .5)';
  ctx.fillStyle = 'rgb(255 255 255 / .85)';
  const [x, y] = [width - min * 0.03, height - min * 0.03];
  ctx.strokeText('Made with Pulsebar', x, y);
  ctx.fillText('Made with Pulsebar', x, y);
}

function drawScene(ctx: CanvasRenderingContext2D, anim: Animated | undefined, frame: number, look: Look) {
  const { width, height } = ctx.canvas;
  ctx.resetTransform();
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, 0, width, height);
  if (look.image) {
    const { width: iw, height: ih } = look.image;
    const scale = Math.min(width / iw, height / ih) * look.imageSize; // 1 = whole image fits inside the frame
    const x = (width - iw * scale) / 2 + look.imageX * width;
    const y = (height - ih * scale) / 2 + look.imageY * height;
    ctx.drawImage(look.image, x, y, iw * scale, ih * scale);
  }

  drawTitle(ctx, look, width, height); // under the bars, and outside the glow layer so it stays sharp

  if (!look.glow) return drawBars(ctx, anim, frame, look, width, height);
  // Glow: draw bars once on a transparent layer, then paint it blurred and sharp. One blur per
  // frame instead of a shadow per bar, which was slower than real time for rounded bars.
  // The blur is a shrink-then-stretch, not ctx.filter: iOS WebViews ignore ctx.filter.
  if (glowLayer?.canvas.width !== width || glowLayer.canvas.height !== height) {
    glowLayer = new OffscreenCanvas(width, height).getContext('2d')!;
    const w = Math.max(1, Math.round(width / GLOW_SHRINK));
    const h = Math.max(1, Math.round(height / GLOW_SHRINK));
    blurLayer = new OffscreenCanvas(w, h).getContext('2d')!;
  }
  glowLayer.clearRect(0, 0, width, height);
  drawBars(glowLayer, anim, frame, look, width, height);
  const small = blurLayer!;
  small.clearRect(0, 0, small.canvas.width, small.canvas.height);
  small.imageSmoothingQuality = 'high';
  small.drawImage(glowLayer.canvas, 0, 0, small.canvas.width, small.canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small.canvas, 0, 0, width, height);
  ctx.drawImage(glowLayer.canvas, 0, 0);
}

function drawTitle(ctx: CanvasRenderingContext2D, look: Look, width: number, height: number) {
  if (look.title) {
    const min = Math.min(width, height);
    ctx.fillStyle = look.titleColor;
    ctx.font = titleFont(look, min);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Centred by default; the offsets are clamped so the whole title always stays inside the frame.
    const maxWidth = width * 0.9;
    const halfW = Math.min(ctx.measureText(look.title).width, maxWidth) / 2;
    const halfH = (Math.round(min * 0.07 * look.titleSize) * 1.2) / 2;
    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
    const x = clamp(width / 2 + look.titleX * width, halfW, width - halfW);
    const y = clamp(height / 2 + look.titleY * height, halfH, height - halfH);
    ctx.fillText(look.title, x, y, maxWidth);
  }
}

function drawBars(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  anim: Animated | undefined, frame: number, look: Look, width: number, height: number,
) {
  const min = Math.min(width, height);
  const paint = (color: string) => (ctx.fillStyle = color);
  ctx.resetTransform();

  // The bars move and scale around the frame centre; the next frame resets the transform.
  ctx.translate(width / 2 + look.vizX * width, height / 2 + look.vizY * height);
  ctx.scale(look.vizSize, look.vizSize);
  ctx.translate(-width / 2, -height / 2);

  const bars = anim?.bars ?? 64;
  const level = (b: number) => anim?.levels[frame * bars + b] ?? 0;
  const cap = (b: number) => anim?.caps[frame * bars + b] ?? 0;

  // 'pixel' snaps lengths to blocks (matches the site's pixel theme); the others are smooth.
  const block = Math.max(2, Math.round(min / 90));
  const size = (v: number, max: number) =>
    look.shape === 'pixel' ? Math.max(1, Math.round((v * max) / block)) * block : Math.max(block, v * max);
  const rect = (x: number, y: number, w: number, h: number) => {
    ctx.beginPath();
    if (look.shape === 'rounded') ctx.roundRect(x, y, w, h, w / 2);
    else ctx.rect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    ctx.fill();
  };
  // 'zigzag' is one line through the ends of the bars, on alternating sides; peak caps are a fainter second line.
  const zigzag = (point: (i: number, value: (b: number) => number) => [number, number], count: number, closed: boolean) => {
    ctx.lineWidth = Math.max(2, min / 120);
    ctx.lineCap = 'round';
    for (const value of look.caps ? [cap, level] : [level]) {
      ctx.globalAlpha = value === cap ? 0.35 : 1;
      for (let i = 0; i < (closed ? count : count - 1); i++) {
        ctx.strokeStyle = barColor(look, i % bars, bars);
        ctx.beginPath();
        ctx.moveTo(...point(i, value));
        ctx.lineTo(...point((i + 1) % count, value));
        ctx.stroke();
      }
    }
  };
  // Every layout is centred in the frame; the title no longer reserves space at the top.
  if (look.layout === 'circle') {
    const cy = height / 2;
    const room = Math.min(width / 2, cy - min * 0.06);
    const radius = room * 0.45;
    const maxLen = room * 0.5;
    if (look.shape === 'zigzag') {
      return zigzag((i, value) => {
        const angle = ((i + 0.5) * Math.PI) / bars + CIRCLE_TILT - Math.PI / 2;
        const r = radius + size(value(i % bars), maxLen) * (i % 2 ? -0.35 : 1); // shorter inwards, so the middle stays open
        return [width / 2 + Math.cos(angle) * r, cy + Math.sin(angle) * r];
      }, bars * 2, true);
    }
    const barWidth = Math.max(2, ((Math.PI * radius) / bars) * 0.6);
    for (let b = 0; b < bars; b++) {
      paint(barColor(look, b, bars));
      const len = size(level(b), maxLen);
      const capAt = size(cap(b), maxLen) + block;
      // Right half runs bass (top) to treble (bottom); the left half is the same sweep turned 180°,
      // so its bass sits at the bottom. The whole ring is tilted 25° because it looked better.
      const a = ((b + 0.5) * Math.PI) / bars + CIRCLE_TILT;
      for (const angle of [a, a + Math.PI]) {
        ctx.save();
        ctx.translate(width / 2, cy);
        ctx.rotate(angle);
        rect(-barWidth / 2, -radius - len, barWidth, len);
        if (look.caps) rect(-barWidth / 2, -radius - capAt - block, barWidth, block);
        ctx.restore();
      }
    }
    return;
  }

  const pad = width * 0.05;
  const slot = (width - 2 * pad) / bars;
  if (look.shape === 'zigzag') {
    return zigzag((i, value) => {
      const x = pad + (i + 0.5) * slot;
      if (look.layout === 'mirror') return [x, height / 2 + size(value(i), height * 0.4) * (i % 2 ? 1 : -1)];
      const max = height * 0.7;
      return [x, (height + max) / 2 - (i % 2 ? 0 : size(value(i), max))];
    }, bars, false);
  }
  const barWidth = Math.max(1, slot * 0.6);
  for (let b = 0; b < bars; b++) {
    paint(barColor(look, b, bars));
    const x = pad + b * slot + (slot - barWidth) / 2;
    if (look.layout === 'bottom') {
      // Bars grow up from a baseline; the block they can fill is centred vertically.
      const max = height * 0.7;
      const base = (height + max) / 2;
      const h = size(level(b), max);
      rect(x, base - h, barWidth, h);
      if (look.caps) rect(x, base - size(cap(b), max) - 2 * block, barWidth, block);
    } else {
      const mid = height / 2;
      const max = (height - mid) * 0.8;
      const half = size(level(b), max);
      rect(x, mid - half, barWidth, half * 2);
      if (look.caps) {
        const c = size(cap(b), max) + block;
        rect(x, mid - c - block, barWidth, block);
        rect(x, mid + c, barWidth, block);
      }
    }
  }
}
