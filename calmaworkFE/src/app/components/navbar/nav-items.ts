import { Profil, Role } from '../../models/auth.models';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
  /** Rôles autorisés à voir le lien ; absent = tout utilisateur connecté. */
  roles?: Role[];
  /** Profils autorisés à voir le lien ; absent = tous les profils. */
  profils?: Profil[];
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
  { label: 'Salles', route: '/reserver', icon: 'meeting_room', roles: ['INSCRIT'] },
  { label: 'Mes réservations', route: '/mes-reservations', icon: 'event_note', roles: ['INSCRIT'] },
  {
    label: 'Autorisations',
    route: '/mes-autorisations',
    icon: 'family_restroom',
    roles: ['INSCRIT'],
    profils: ['ELEVE_SECONDAIRE'],
  },
  { label: 'Mon profil', route: '/profil', icon: 'account_circle' },
  { label: 'Espace gérant', route: '/gerant/dashboard', icon: 'space_dashboard', roles: ['GERANT'] },
];
