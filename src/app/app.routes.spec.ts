import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { routes } from './app.routes';

describe('routes', () => {
  it('sends the old Soundwave links to Pulsebar', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/tools/soundwave');
    expect(router.url).toBe('/tools/pulsebar');
    await router.navigateByUrl('/projects/soundwave');
    expect(router.url).toBe('/projects/pulsebar');
  });
});
