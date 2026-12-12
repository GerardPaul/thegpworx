import { Directive, DestroyRef, ElementRef, inject, signal } from '@angular/core';

/** Headings with class="cursor": the block cursor blinks only while the heading is on screen (styles.css). */
@Directive({
  selector: '.cursor',
  host: { '[class.in-view]': 'inView()' },
})
export class Cursor {
  inView = signal(false);

  constructor() {
    const observer = new IntersectionObserver(([entry]) => this.inView.set(entry.isIntersecting), { threshold: 1 });
    observer.observe(inject(ElementRef).nativeElement);
    inject(DestroyRef).onDestroy(() => observer.disconnect());
  }
}
