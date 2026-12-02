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
    // Page plein écran (présentation + formulaire) : pas de barre de navigation ni de pied de page génériques
    data: { publicLayout: true },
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
  // Extension 10 : profil de l'utilisateur connecté, tous rôles confondus
  {
    path: 'profil',
    loadComponent: () => import('./pages/profil/profil').then((m) => m.ProfilPage),
    canActivate: [authGuard],
    title: 'Mon profil - Calma WorkSpace',
  },
  // US09 : réservation d'une salle, réservée aux inscrits (le serveur renvoie aussi 403 aux autres rôles)
  {
    path: 'reserver',
    loadComponent: () => import('./pages/reserver/reserver').then((m) => m.Reserver),
    canActivate: [roleGuard],
    data: { roles: ['INSCRIT'] },
    title: 'Réserver une salle - Calma WorkSpace',
  },
  // US12 : suivi de ses réservations (à venir / passées), réservé aux inscrits
  {
    path: 'mes-reservations',
    loadComponent: () => import('./pages/mes-reservations/mes-reservations').then((m) => m.MesReservationsPage),
    canActivate: [roleGuard],
    data: { roles: ['INSCRIT'] },
    title: 'Mes réservations - Calma WorkSpace',
  },
  {
    path: 'agent-paiements',
    loadComponent: () => import('./pages/agent-paiements/agent-paiements').then((m) => m.AgentPaiements),
    canActivate: [roleGuard],
    data: { roles: ['AGENT_PAIEMENT'] },
    title: 'Encaissements - Calma WorkSpace',
  },
  {
    path: 'agent-suivi/planning',
    loadComponent: () => import('./pages/agent-suivi-planning/agent-suivi-planning').then((m) => m.AgentSuiviPlanning),
    canActivate: [roleGuard],
    data: { roles: ['AGENT_SUIVI', 'GERANT'] },
    title: 'Planning du jour - Calma WorkSpace',
  },
  {
    path: 'agent-suivi/occupation',
    loadComponent: () => import('./pages/agent-suivi-occupation/agent-suivi-occupation')
      .then((m) => m.AgentSuiviOccupation),
    canActivate: [roleGuard],
    data: { roles: ['AGENT_SUIVI', 'GERANT'] },
    title: 'Occupation des salles - Calma WorkSpace',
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
      {
        path: 'tarifs',
        loadComponent: () => import('./pages/gerant-tarifs/gerant-tarifs').then((m) => m.GerantTarifs),
        title: 'Tarification - Calma WorkSpace',
      },
      {
        path: 'reservations',
        loadComponent: () => import('./pages/gerant-reservations/gerant-reservations')
          .then((m) => m.GerantReservations),
        title: 'Supervision des réservations - Calma WorkSpace',
      },
      // Même page « Mon profil », dans la mise en page de l'espace gérant
      {
        path: 'profil',
        loadComponent: () => import('./pages/profil/profil').then((m) => m.ProfilPage),
        title: 'Mon profil - Calma WorkSpace',
      },
      // Fonctionnalités pas encore développées : page « Bientôt disponible »
      ...(['rapports', 'parametres'] as const).map((path) => ({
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
