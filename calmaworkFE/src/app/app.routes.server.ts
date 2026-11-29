import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // La session vit dans le navigateur (localStorage) : les pages protégées ne peuvent pas être prérendues
  { path: 'accueil', renderMode: RenderMode.Client },
  { path: 'gerant', renderMode: RenderMode.Client },
  { path: 'gerant/**', renderMode: RenderMode.Client },
  // US07 / US08 : catalogue, fiche et recherche de salles (pages protégées)
  { path: 'salles', renderMode: RenderMode.Client },
  { path: 'salles/**', renderMode: RenderMode.Client },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
