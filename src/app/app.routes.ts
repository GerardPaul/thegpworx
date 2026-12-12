import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'TheGPWorx — Gerard Paul Labitad, Senior Web Developer', loadComponent: () => import('./pages/home/home').then(m => m.Home) },
  { path: 'projects', title: 'Projects — TheGPWorx', loadComponent: () => import('./pages/projects/projects').then(m => m.Projects) },
  { path: 'projects/soundwave', redirectTo: 'projects/pulsebar' }, // old name, keeps shared links working
  { path: 'projects/:slug', loadComponent: () => import('./pages/project-detail/project-detail').then(m => m.ProjectDetail) },
  { path: 'tools/pulsebar', title: 'Pulsebar — TheGPWorx', loadComponent: () => import('./tools/pulsebar/pulsebar').then(m => m.Pulsebar) },
  { path: 'tools/soundwave', redirectTo: 'tools/pulsebar' },
  // Hobbies and Life pages come later.
  { path: '**', title: 'Page not found — TheGPWorx', loadComponent: () => import('./pages/not-found/not-found').then(m => m.NotFound) },
];
