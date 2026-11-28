import { Routes } from '@angular/router';

import { authGuard } from './guards/auth.guard';

// Pages chargées à la demande (lazy) : le bundle initial reste léger malgré Angular Material.
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'accueil' },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
    title: 'Connexion - Calma WorkSpace',
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register').then((m) => m.Register),
    title: 'Créer un compte - Calma WorkSpace',
  },
  // Routes protégées : ajouter canActivate: [authGuard] (US03 : data + guard de rôle si besoin)
  {
    path: 'accueil',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
    canActivate: [authGuard],
    title: 'Accueil - Calma WorkSpace',
  },
  // Guide de style (non lié dans la navigation) : référence visuelle des composants
  {
    path: 'design-system',
    loadComponent: () => import('./pages/design-system/design-system').then((m) => m.DesignSystem),
    title: 'Guide de style - Calma WorkSpace',
  },
  {
    path: '**',
    loadComponent: () => import('./pages/not-found/not-found').then((m) => m.NotFound),
    title: 'Page introuvable - Calma WorkSpace',
  },
];
