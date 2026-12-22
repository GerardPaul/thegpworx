import { Layout, Look, Shape, barColor, drawFrame } from './draw';
import { animate } from './spectrum';

const BARS = 32;
const base: Look = {
  layout: 'mirror', shape: 'pixel', colorMode: 'solid', bar: '#ff0000', bar2: '#0000ff', bg: '#00ff00',
  glow: false, caps: false, title: '', imageSize: 1, imageX: 0, imageY: 0, vizSize: 1, vizX: 0, vizY: 0,
  titleFont: 'sans', titleColor: '#0000ff', titleSize: 1, titleX: 0, titleY: 0,
};

function canvas(width: number, height: number) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  return c.getContext('2d', { willReadFrequently: true })!;
}

/** Pure-red pixels in the columns [x, x + w). */
const countRed = (ctx: CanvasRenderingContext2D, x = 0, w = ctx.canvas.width) => {
  const px = ctx.getImageData(x, 0, w, ctx.canvas.height).data;
  let n = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i] === 255 && px[i + 1] === 0 && px[i + 2] === 0) n++;
  return n;
};

describe('barColor', () => {
  it('blends a gradient from the first to the second colour', () => {
    const look = { ...base, colorMode: 'gradient' as const };
    expect(barColor(look, 0, 3)).toBe('rgb(255 0 0)');
    expect(barColor(look, 2, 3)).toBe('rgb(0 0 255)');
    expect(barColor(look, 1, 3)).toBe('rgb(128 0 128)');
  });

  it('sweeps hue for rainbow and uses one colour for solid', () => {
    expect(barColor({ ...base, colorMode: 'rainbow' }, 0, 4)).toBe('hsl(0 90% 60%)');
    expect(barColor({ ...base, colorMode: 'rainbow' }, 3, 4)).toBe('hsl(300 90% 60%)');
    expect(barColor(base, 3, 4)).toBe('#ff0000');
  });
});

describe('drawFrame', () => {
  const layouts: Layout[] = ['mirror', 'bottom', 'circle'];
  const shapes: Shape[] = ['pixel', 'solid', 'rounded', 'zigzag'];
  const loud = animate(new Float32Array(BARS).fill(1), BARS, 1, 0.1);

  it('keeps the background exact (green screen) and draws bars in every layout, shape and format', () => {
    for (const [w, h] of [[320, 180], [180, 320], [240, 240]]) {
      const ctx = canvas(w, h);
      for (const layout of layouts) {
        for (const shape of shapes) {
          drawFrame(ctx, loud, 0, { ...base, layout, shape, caps: true });
          const label = `${w}x${h} ${layout}/${shape}`;
          expect(Array.from(ctx.getImageData(0, 0, 1, 1).data)).withContext(label).toEqual([0, 255, 0, 255]);
          expect(countRed(ctx)).withContext(label).toBeGreaterThan(500);
        }
      }
    }
  });

  it('adds a glow around the bars without losing the sharp bars', () => {
    const plain = canvas(320, 180);
    drawFrame(plain, loud, 0, { ...base, shape: 'rounded' });
    const glowing = canvas(320, 180);
    drawFrame(glowing, loud, 0, { ...base, shape: 'rounded', glow: true });
    const notBackground = (ctx: CanvasRenderingContext2D) => {
      const px = ctx.getImageData(0, 0, 320, 180).data;
      let n = 0;
      for (let i = 0; i < px.length; i += 4) if (!(px[i] === 0 && px[i + 1] === 255 && px[i + 2] === 0)) n++;
      return n;
    };
    expect(notBackground(glowing)).toBeGreaterThan(notBackground(plain)); // halo spreads past the bars
    expect(countRed(glowing)).toBeGreaterThan(countRed(plain) / 2); // bars still drawn sharp on top
  });

  it('draws a flat line of bars before any audio is loaded', () => {
    const idle = canvas(320, 180);
    drawFrame(idle, undefined, 0, base);
    const full = canvas(320, 180);
    drawFrame(full, loud, 0, base);
    expect(countRed(idle)).toBeGreaterThan(0);
    expect(countRed(idle)).toBeLessThan(countRed(full) / 10);
  });

  it('moves and resizes the bars with size and position', () => {
    // Red pixels in the left / right half of the frame.
    const halves = (look: Look) => {
      const ctx = canvas(320, 180);
      drawFrame(ctx, loud, 0, look);
      return [countRed(ctx, 0, 160), countRed(ctx, 160, 160)];
    };
    const [left, right] = halves(base);
    expect(Math.abs(left - right) / right).toBeLessThan(0.1); // centred by default
    const [movedLeft, movedRight] = halves({ ...base, vizSize: 0.4, vizX: 0.25 });
    expect(movedLeft).toBe(0); // all bars now sit in the right half
    expect(movedRight).toBeGreaterThan(0);
    expect(movedRight).toBeLessThan(right); // and they're smaller
  });

  // Pure-blue (title colour) pixels in rows [y, y + h), with tiny bars so only the title counts.
  const titleFrame = (look: Partial<Look>, ctx = canvas(320, 180)) => {
    drawFrame(ctx, undefined, 0, { ...base, layout: 'circle', vizSize: 0.01, title: 'HELLO', ...look });
    return ctx;
  };
  const blue = (ctx: CanvasRenderingContext2D, y = 0, h = ctx.canvas.height) => {
    const px = ctx.getImageData(0, y, ctx.canvas.width, h).data;
    let n = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i] === 0 && px[i + 1] === 0 && px[i + 2] === 255) n++;
    return n;
  };
  /** Pixels that aren't the green background, so anti-aliased edges count too. */
  const ink = (ctx: CanvasRenderingContext2D) => {
    const px = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data;
    let n = 0;
    for (let i = 0; i < px.length; i += 4) if (!(px[i] === 0 && px[i + 1] === 255 && px[i + 2] === 0)) n++;
    return n;
  };

  it('draws the title centred in its own colour, and moves and resizes it', () => {
    const centred = titleFrame({});
    expect(blue(centred, 0, 90)).toBeGreaterThan(0);
    expect(blue(centred, 90, 90)).toBeGreaterThan(0); // straddles the middle
    expect(countRed(centred)).toBe(0); // not the bar colour
    const up = titleFrame({ titleY: -0.3 });
    expect(blue(up, 90, 90)).toBe(0);
    expect(blue(up, 0, 90)).toBeGreaterThan(0);
    const down = titleFrame({ titleY: 0.3 });
    expect(blue(down, 0, 90)).toBe(0);
    expect(blue(down, 90, 90)).toBeGreaterThan(0);
    expect(blue(titleFrame({ titleSize: 2 }))).toBeGreaterThan(blue(centred) * 2); // bigger text, more pixels
  });

  it('keeps the whole title inside the frame when moved to an edge', () => {
    for (const titleSize of [1, 3]) {
      const whole = ink(titleFrame({ titleSize }));
      for (const look of [{ titleX: 0.5 }, { titleX: -0.5 }, { titleY: 0.5 }, { titleY: -0.5 }, { titleX: 0.5, titleY: 0.5 }]) {
        const label = JSON.stringify({ titleSize, ...look });
        // Same text, just moved (half of it would be cut off without the clamp); edges shift with sub-pixel positions.
        expect(Math.abs(ink(titleFrame({ titleSize, ...look })) - whole) / whole).withContext(label).toBeLessThan(0.1);
      }
    }
  });

  it('draws the watermark in the bottom right corner only when asked, over any layout', () => {
    for (const layout of layouts) {
      const changed = (watermark: boolean) => {
        const [plain, marked] = [canvas(320, 180), canvas(320, 180)];
        drawFrame(plain, loud, 0, { ...base, layout });
        drawFrame(marked, loud, 0, { ...base, layout, watermark });
        const [a, b] = [plain, marked].map(c => c.getImageData(0, 0, 320, 180).data);
        const at: [number, number][] = [];
        for (let i = 0; i < a.length; i += 4) {
          if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) at.push([(i / 4) % 320, Math.floor(i / 4 / 320)]);
        }
        return at;
      };
      expect(changed(false)).withContext(layout).toEqual([]);
      const mark = changed(true);
      expect(mark.length).withContext(layout).toBeGreaterThan(50);
      expect(mark.every(([x, y]) => x > 160 && y > 150)).withContext(layout).toBeTrue();
    }
  });

  it('never blurs the title with the glow', () => {
    const look = { titleY: -0.4, vizSize: 0.3 };
    const plain = titleFrame(look).getImageData(0, 0, 320, 40).data;
    const glowing = titleFrame({ ...look, glow: true }).getImageData(0, 0, 320, 40).data;
    expect(Array.from(glowing)).toEqual(Array.from(plain));
  });

  it('shrinks the background image, showing the background colour around it', () => {
    const img = canvas(4, 4);
    img.fillStyle = '#0000ff';
    img.fillRect(0, 0, 4, 4);
    const ctx = canvas(320, 180);
    // Half of the fitted 180x180 square: 90x90 at x 115..205, y 45..135.
    drawFrame(ctx, undefined, 0, { ...base, image: img.canvas as unknown as ImageBitmap, imageSize: 0.5 });
    expect(Array.from(ctx.getImageData(160, 20, 1, 1).data)).toEqual([0, 255, 0, 255]);
    expect(Array.from(ctx.getImageData(160, 60, 1, 1).data)).toEqual([0, 0, 255, 255]); // above the idle bars at mid height
  });

  it('moves the background image with its position', () => {
    const img = canvas(4, 4);
    img.fillStyle = '#0000ff';
    img.fillRect(0, 0, 4, 4);
    const ctx = canvas(320, 180);
    // Half-size image (90x90 at x 115..205) shifted right by a quarter of the width -> x 195..285.
    drawFrame(ctx, undefined, 0, { ...base, image: img.canvas as unknown as ImageBitmap, imageSize: 0.5, imageX: 0.25 });
    expect(Array.from(ctx.getImageData(150, 60, 1, 1).data)).toEqual([0, 255, 0, 255]);
    expect(Array.from(ctx.getImageData(270, 60, 1, 1).data)).toEqual([0, 0, 255, 255]);
  });

  it('fits the whole background image inside the frame', () => {
    const img = canvas(4, 4);
    img.fillStyle = '#0000ff';
    img.fillRect(0, 0, 4, 4);
    const ctx = canvas(320, 180);
    drawFrame(ctx, undefined, 0, { ...base, image: img.canvas as unknown as ImageBitmap });
    // A square image in a 320x180 frame: 180x180 at x 70..250, background colour either side.
    expect(Array.from(ctx.getImageData(0, 0, 1, 1).data)).toEqual([0, 255, 0, 255]);
    expect(Array.from(ctx.getImageData(319, 179, 1, 1).data)).toEqual([0, 255, 0, 255]);
    expect(Array.from(ctx.getImageData(75, 1, 1, 1).data)).toEqual([0, 0, 255, 255]);
    expect(Array.from(ctx.getImageData(245, 178, 1, 1).data)).toEqual([0, 0, 255, 255]);
  });
});
