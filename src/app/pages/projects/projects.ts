import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { projectLabel, projects } from '../../data/projects';
import { ProjectStory } from '../../shared/project-story';
import { Cursor } from '../../shared/cursor';

@Component({
  selector: 'app-projects',
  imports: [ProjectStory, RouterLink, Cursor],
  template: `
    <app-project-story belowHeader [titleLevel]="2">
      <h1 class="cursor text-4xl font-semibold sm:text-6xl">Projects<span class="text-error">.</span></h1>
    </app-project-story>

    <!-- Every project at a glance (the story above shows one platform at a time). -->
    <section class="mx-auto max-w-6xl snap-start px-4 py-16 sm:px-6">
      <h2 class="cursor text-4xl font-semibold sm:text-6xl">All projects<span class="text-error">.</span></h2>
      <ul class="mt-10 border-t border-line">
        @for (p of projects; track p.slug) {
          <li>
            <a [routerLink]="['/projects', p.slug]"
               class="group grid grid-cols-[3.5rem_1fr] gap-x-4 border-b border-line py-4 transition-colors hover:bg-surface sm:grid-cols-[4rem_1fr_auto] sm:items-baseline sm:gap-x-6 sm:px-3">
              <span class="font-display text-sm text-muted">{{ p.year }}</span>
              <span>
                <span class="font-display text-lg text-fg transition-colors group-hover:text-accent sm:text-xl">{{ p.title }}</span>
                <span class="mt-1 block text-muted">{{ p.tagline }}</span>
              </span>
              <span class="col-start-2 mt-2 font-display text-xs uppercase tracking-widest text-muted sm:col-start-auto sm:mt-0">
                {{ label(p) ? label(p) + ' · ' : '' }}{{ p.platform === 'web' ? 'Web' : 'Mobile' }}
              </span>
            </a>
          </li>
        }
      </ul>
    </section>
  `,
})
export class Projects {
  projects = projects;
  label = projectLabel;
}
