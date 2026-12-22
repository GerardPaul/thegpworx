import { DEFAULTS, RESETS, Settings, fallFor, isProOption, sanitize, snap, toFree } from './settings';

describe('settings', () => {
  it('keeps valid stored values', () => {
    const stored = { ...DEFAULTS, format: 'portrait', layout: 'circle', bar: '#123abc', bars: 128, sensitivity: 1.5, glow: true };
    expect(sanitize(stored)).toEqual(stored as typeof DEFAULTS);
  });

  it('replaces invalid or missing values with defaults', () => {
    const s = sanitize({ format: 'huge', bar: 'red', bars: 7, sensitivity: 99, smoothness: -1, glow: 'yes', extra: 1, vizX: 2, vizSize: 0, imageSize: '1' });
    expect(s).toEqual(DEFAULTS);
    expect(sanitize(null)).toEqual(DEFAULTS);
    expect(sanitize('junk')).toEqual(DEFAULTS);
  });

  it('steps, clamps and rounds numeric settings', () => {
    expect(snap('vizX', 0.1 + 0.2)).toBe(0.3); // no 0.30000000000000004
    expect(snap('vizSize', 1 + 0.05)).toBe(1.05);
    expect(snap('vizSize', 9)).toBe(1.5);
    expect(snap('titleX', -9)).toBe(-0.5);
    expect(snap('sensitivity', 1.03)).toBe(1.05); // snaps to the 0.05 step
  });

  it('keeps a valid title font and rejects unknown ones', () => {
    expect(sanitize({ titleFont: 'serif' }).titleFont).toBe('serif');
    expect(sanitize({ titleFont: 'Comic Sans' }).titleFont).toBe(DEFAULTS.titleFont);
  });

  it('swaps only Pro options for their defaults in the free version', () => {
    const free: Settings = { ...DEFAULTS, layout: 'bottom', colorMode: 'gradient', titleFont: 'jersey', glow: true };
    expect(toFree(free)).toEqual(free);
    for (const titleFont of ['serif', 'mono', 'bold'] as const) {
      expect(toFree({ ...free, layout: 'circle', colorMode: 'rainbow', titleFont }))
        .toEqual({ ...DEFAULTS, glow: true });
    }
    expect(toFree({ ...free, shape: 'zigzag' })).toEqual({ ...free, shape: DEFAULTS.shape });
    expect(isProOption('layout', 'circle')).toBeTrue();
    expect(isProOption('shape', 'zigzag')).toBeTrue();
    expect(isProOption('shape', 'solid')).toBeFalse();
  });

  it('maps smoothness to a fall speed, keeping the original feel as default', () => {
    expect(fallFor(0)).toBeGreaterThan(fallFor(1));
    expect(fallFor(DEFAULTS.smoothness)).toBeCloseTo(0.06, 2);
  });

  it('has its own title colour, validated as hex, and sits the title a little above centre', () => {
    expect(DEFAULTS.titleColor).toBe('#38bdf8');
    expect(DEFAULTS.titleY).toBe(-0.05);
    expect(sanitize({ titleColor: '#A3E635' }).titleColor).toBe('#A3E635');
    expect(sanitize({ titleColor: 'red' }).titleColor).toBe(DEFAULTS.titleColor);
    expect(sanitize({ titleColor: '#fff' }).titleColor).toBe(DEFAULTS.titleColor);
  });

  it('resets only the settings of one section, to their defaults', () => {
    expect(Object.keys(RESETS.title).sort()).toEqual(['titleColor', 'titleFont', 'titleSize', 'titleX', 'titleY']);
    expect(Object.keys(RESETS.image).sort()).toEqual(['imageSize', 'imageX', 'imageY']);
    expect(Object.keys(RESETS.bars).sort()).toEqual(['bars', 'caps', 'glow', 'layout', 'shape']);
    expect(Object.keys(RESETS.move).sort()).toEqual(['sensitivity', 'smoothness', 'vizSize', 'vizX', 'vizY']);
    expect(Object.keys(RESETS.colors).sort()).toEqual(['bar', 'bar2', 'bg', 'colorMode']);
    for (const patch of [RESETS.title, RESETS.image, RESETS.bars, RESETS.move, RESETS.colors]) {
      for (const [k, v] of Object.entries(patch)) expect(v).withContext(k).toEqual(DEFAULTS[k as keyof typeof DEFAULTS]);
    }
  });

  it('centres the title at true centre and the bars at 0, keeping their size', () => {
    expect(RESETS.centerTitle).toEqual({ titleX: 0, titleY: 0 });
    expect(RESETS.centerBars).toEqual({ vizX: 0, vizY: 0 });
  });
});
