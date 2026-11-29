import { Role } from '../../models/auth.models';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
  /** Rôles autorisés à voir le lien ; absent = tout utilisateur connecté. */
  roles?: Role[];
  /** true : lien actif seulement sur sa route exacte (« /salles » ne doit pas l'être sur « /salles/recherche »). */
  exact?: boolean;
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
  { label: 'Catalogue des salles', route: '/salles', icon: 'grid_view', exact: true },
  // US08 : recherche des salles disponibles (date, créneau, nombre de personnes)
  { label: 'Rechercher une salle', route: '/salles/recherche', icon: 'event_available' },
  { label: 'Espace gérant', route: '/gerant/dashboard', icon: 'space_dashboard', roles: ['GERANT'] },
];
