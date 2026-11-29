import { Role } from '../../models/auth.models';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
  /** Rôles autorisés à voir le lien ; absent = tout utilisateur connecté. */
  roles?: Role[];
}

/**
 * Liens de la barre de navigation pour un utilisateur connecté, filtrés selon son rôle.
 * Pour ajouter une fonctionnalité : déclarer la route dans app.routes.ts (avec authGuard, ou roleGuard et
 * data.roles) puis l'ajouter ici avec les mêmes rôles. Exemples à venir :
 *   { label: 'Salles', route: '/salles', icon: 'meeting_room' },
 *   { label: 'Suivi', route: '/suivi', icon: 'fact_check', roles: ['AGENT_SUIVI'] },
 *   { label: 'Paiements', route: '/paiement', icon: 'payments', roles: ['AGENT_PAIEMENT'] },
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Accueil', route: '/accueil', icon: 'home' },
  // US07 : tout utilisateur connecté (la gestion du parc reste dans l'espace gérant, « Gestion des salles »)
  { label: 'Catalogue des salles', route: '/salles', icon: 'grid_view' },
  { label: 'Espace gérant', route: '/gerant/dashboard', icon: 'space_dashboard', roles: ['GERANT'] },
];
