import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Pulsebar, loadSettings } from './pulsebar';
import { DEFAULTS, FREE_SECONDS } from './settings';

describe('loadSettings', () => {
  const keys = ['pulsebar-settings', 'soundwave-settings'];
  afterEach(() => keys.forEach(k => localStorage.removeItem(k)));

  it('falls back to settings saved under the old Soundwave name', () => {
    localStorage.setItem('soundwave-settings', JSON.stringify({ shape: 'solid' }));
    expect(loadSettings().shape).toBe('solid');
  });

  it('prefers the new key once it exists', () => {
    localStorage.setItem('soundwave-settings', JSON.stringify({ layout: 'mirror' }));
    localStorage.setItem('pulsebar-settings', JSON.stringify({ layout: 'bottom' }));
    expect(loadSettings().layout).toBe('bottom');
  });

  it('swaps a saved Pro option for its default', () => {
    localStorage.setItem('pulsebar-settings', JSON.stringify({ layout: 'circle', shape: 'solid' }));
    expect(loadSettings()).toEqual({ ...DEFAULTS, shape: 'solid' });
  });
});

describe('Pulsebar free version', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Pulsebar], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Pulsebar);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const button = (name: string) =>
      Array.from(page.querySelectorAll('button')).find(b => b.textContent!.replace(/\s+/g, ' ').trim() === name)!;
    return { fixture, tool: fixture.componentInstance, page, button };
  }
  afterEach(() => localStorage.removeItem('pulsebar-settings'));

  it('opens the Pro message for locked options without changing the setting', async () => {
    const { fixture, tool, page, button } = await render();
    tool.title.set('Song'); // shows the font options
    await fixture.whenStable();
    const before = tool.settings();
    const dialog = page.querySelector<HTMLDialogElement>('dialog[aria-labelledby="pro-title"]')!;
    for (const name of ['Circle Pro', 'Zigzag Pro', 'Rainbow Pro', 'Serif Pro', 'Mono Pro', 'Impact Pro', 'Remove watermark']) {
      button(name).click();
      expect(dialog.open).withContext(name).toBeTrue();
      expect(tool.settings()).withContext(name).toEqual(before);
      dialog.close();
    }
    button('Bottom').click();
    expect(dialog.open).toBeFalse();
    expect(tool.settings().layout).toBe('bottom');
  });

  it('blocks exporting clips over 2 minutes, with a little tolerance for the slider', async () => {
    const { fixture, tool, page, button } = await render();
    tool.audioUrl.set('data:audio/wav;base64,');
    tool.duration.set(300);
    const clip = async (start: number, end: number) => {
      tool.trimStart.set(start);
      tool.trimEnd.set(end);
      await fixture.whenStable();
      return { blocked: button('Export MP4').disabled, explained: page.textContent!.includes('Shorten the clip to export it.') };
    };
    expect(await clip(0, FREE_SECONDS)).toEqual({ blocked: false, explained: false });
    expect(await clip(100.1, 100.1 + FREE_SECONDS + 0.04)).toEqual({ blocked: false, explained: false });
    expect(await clip(0, FREE_SECONDS + 0.1)).toEqual({ blocked: true, explained: true });
    expect(page.textContent).toContain('Free videos can be up to 2 minutes long.');
  });

  it('starts a long recording with a 2-minute clip', async () => {
    const { tool } = await render();
    const buffer = new AudioBuffer({ length: 150 * 8000, sampleRate: 8000 });
    spyOn(OfflineAudioContext.prototype, 'decodeAudioData').and.resolveTo(buffer);
    const input = { files: [new File([], 'song.wav')], value: '' };
    await tool.load({ target: input } as unknown as Event);
    expect(tool.error()).toBe('');
    expect(tool.duration()).toBe(150);
    expect([tool.trimStart(), tool.trimEnd()]).toEqual([0, FREE_SECONDS]);
  });

  it('always draws the watermark', async () => {
    expect((await render()).tool.look().watermark).toBeTrue();
  });
});
