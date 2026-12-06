import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // La session vit dans le navigateur (localStorage) : les pages protégées ne peuvent pas être prérendues
  { path: 'accueil', renderMode: RenderMode.Client },
  { path: 'gerant', renderMode: RenderMode.Client },
  { path: 'gerant/**', renderMode: RenderMode.Client },
  { path: 'suivi/**', renderMode: RenderMode.Client },
  // US2 : lien parent avec jeton personnel — jamais prérendu, chargé dans le navigateur
  { path: 'autorisation/:token', renderMode: RenderMode.Client },
  { path: 'parent/inscription/:token', renderMode: RenderMode.Client },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
