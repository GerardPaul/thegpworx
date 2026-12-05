import { loadSettings } from './pulsebar';

describe('loadSettings', () => {
  const keys = ['pulsebar-settings', 'soundwave-settings'];
  afterEach(() => keys.forEach(k => localStorage.removeItem(k)));

  it('falls back to settings saved under the old Soundwave name', () => {
    localStorage.setItem('soundwave-settings', JSON.stringify({ layout: 'circle' }));
    expect(loadSettings().layout).toBe('circle');
  });

  it('prefers the new key once it exists', () => {
    localStorage.setItem('soundwave-settings', JSON.stringify({ layout: 'circle' }));
    localStorage.setItem('pulsebar-settings', JSON.stringify({ layout: 'bottom' }));
    expect(loadSettings().layout).toBe('bottom');
  });
});
