import { Component } from '@angular/core';
import { SocialLinks } from '../shared/social-links';

@Component({
  selector: 'app-footer',
  imports: [SocialLinks],
  template: `
    <!-- Extra bottom room on phones so the floating back-to-top button never covers the footer. -->
    <footer class="snap-end border-t-4 border-dashed border-line px-4 pb-24 pt-10 text-center text-sm text-muted sm:pb-10">
      <app-social-links class="mb-4 justify-center" size="h-5" />
      <p class="font-display"><span class="font-sans">©</span> {{ year }} TheGPWorx. All rights reserved.</p>
    </footer>
  `,
})
export class Footer {
  year = new Date().getFullYear();
}
