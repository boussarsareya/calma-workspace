import { Routes } from '@angular/router';

import { authGuard } from './guards/auth.guard';
import { roleGuard } from './guards/role.guard';

// Pages chargées à la demande (lazy) : le bundle initial reste léger malgré Angular Material.
export const routes: Routes = [
  // Page d'accueil publique (vitrine) : elle a son propre en-tête et pied de page (data.publicLayout)
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/landing/landing').then((m) => m.Landing),
    data: { publicLayout: true },
    title: 'Calma WorkSpace - Coworking et salles de réunion à Tunis',
  },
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
  // US07 : consultation des salles, ouverte à tout utilisateur connecté
  {
    path: 'salles',
    loadComponent: () => import('./pages/salles/salles').then((m) => m.Salles),
    canActivate: [authGuard],
    title: 'Catalogue des salles - Calma WorkSpace',
  },
  // US08 : déclarée avant salles/:id
  {
    path: 'salles/recherche',
    loadComponent: () => import('./pages/salles-recherche/salles-recherche').then((m) => m.SallesRecherche),
    canActivate: [authGuard],
    title: 'Rechercher une salle - Calma WorkSpace',
  },
  {
    path: 'salles/:id',
    loadComponent: () => import('./pages/salle-detail/salle-detail').then((m) => m.SalleDetail),
    canActivate: [authGuard],
    title: 'Fiche de la salle - Calma WorkSpace',
  },
  // Espace gérant : menu latéral (data.adminLayout), réservé au rôle GERANT (roleGuard + data.roles)
  {
    path: 'gerant',
    canActivate: [roleGuard],
    data: { roles: ['GERANT'], adminLayout: true },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/gerant-dashboard/gerant-dashboard').then((m) => m.GerantDashboard),
        title: 'Dashboard - Calma WorkSpace',
      },
      {
        path: 'agents',
        loadComponent: () => import('./pages/gerant-agents/gerant-agents').then((m) => m.GerantAgents),
        title: 'Gestion des agents - Calma WorkSpace',
      },
      {
        path: 'salles',
        loadComponent: () => import('./pages/gerant-salles/gerant-salles').then((m) => m.GerantSalles),
        title: 'Gestion des salles - Calma WorkSpace',
      },
      {
        path: 'regles',
        loadComponent: () => import('./pages/gerant-regles/gerant-regles').then((m) => m.GerantRegles),
        title: 'Règles de réservation - Calma WorkSpace',
      },
      // Fonctionnalités pas encore développées : page « Bientôt disponible »
      ...(['reservations', 'rapports', 'parametres'] as const).map((path) => ({
        path,
        loadComponent: () => import('./pages/gerant-a-venir/gerant-a-venir').then((m) => m.GerantAVenir),
        data: { feature: path },
        title: 'Bientôt disponible - Calma WorkSpace',
      })),
    ],
  },
  {
    path: 'acces-refuse',
    loadComponent: () => import('./pages/access-denied/access-denied').then((m) => m.AccessDenied),
    title: 'Accès refusé - Calma WorkSpace',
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
