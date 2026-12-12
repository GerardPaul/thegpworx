import { Component, booleanAttribute, input } from '@angular/core';

/** A project screenshot, or a styled placeholder until one is provided. `phone` gives it a phone-screen shape. */
@Component({
  selector: 'app-project-image',
  template: `
    @if (src(); as src) {
      <img [src]="src" [alt]="alt()" loading="lazy" class="h-full w-full object-contain" [class]="phone() ? 'p-2' : 'p-4 sm:p-8'">
    } @else {
      <div class="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-muted">
        <!-- Image: Pixelarticons (MIT, Gerrit Halfmann) -->
        <svg class="h-10 w-10" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M4 2h16v2H4zm0 18h16v2H4zM2 4h2v16H2zm18 0h2v16h-2zm-4 8h2v2h-2zm-2 2h2v2h-2zm4 0h2v2h-2zm-8 0h2v2h-2zm2 2h2v2h-2zm2 2h2v2h-2z" />
          <path d="M20 16h2v2h-2zM8 16h2v2H8zm-2 2h2v2H6zM8 6h2v2H8zM6 8h2v2H6zm2 2h2v2H8zm2-2h2v2h-2z" />
        </svg>
        <span class="font-display text-sm uppercase tracking-widest">Screenshots soon</span>
      </div>
    }
  `,
  host: {
    class: 'pixel-border block overflow-hidden bg-surface',
    '[class]': "phone() ? 'aspect-[9/19.5]' : 'aspect-video'",
  },
})
export class ProjectImage {
  src = input<string>();
  alt = input.required<string>();
  phone = input(false, { transform: booleanAttribute });
}
