import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Cursor } from '../../shared/cursor';

/** Unknown URLs: a "game over" screen instead of a silent redirect home. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink, Cursor],
  template: `
    <section class="mx-auto flex min-h-[calc(100svh-3.5rem)] max-w-6xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <h1 class="cursor text-4xl font-semibold sm:text-6xl">Game over<span class="text-error">.</span></h1>
      <p class="mt-6 max-w-xl text-lg text-fg/80">404: this page doesn't exist. It may have moved, or the link has a typo.</p>
      <p class="mt-10 font-display text-xl">Continue?</p>
      <div class="mt-6 flex flex-wrap justify-center gap-4">
        <a routerLink="/" class="btn btn-primary">Home</a>
        <a routerLink="/projects" class="btn btn-secondary">Projects</a>
      </div>
    </section>
  `,
})
export class NotFound {}
