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
 *   { label: 'Planning du jour', route: '/agent-suivi/planning', icon: 'calendar_month', roles: ['AGENT_SUIVI', 'GERANT'] },
 *   { label: 'Occupation des salles', route: '/agent-suivi/occupation', icon: 'meeting_room', roles: ['AGENT_SUIVI', 'GERANT'] },
 *   { label: 'Encaissements', route: '/agent-paiements', icon: 'payments', roles: ['AGENT_PAIEMENT'] },
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Accueil', route: '/accueil', icon: 'home' },
  { label: 'Salles', route: '/reserver', icon: 'meeting_room', roles: ['INSCRIT'] },
  { label: 'Mes réservations', route: '/mes-reservations', icon: 'event_note', roles: ['INSCRIT'] },
  { label: 'Encaissements', route: '/agent-paiements', icon: 'payments', roles: ['AGENT_PAIEMENT'] },
  { label: 'Planning du jour', route: '/agent-suivi/planning', icon: 'calendar_month', roles: ['AGENT_SUIVI', 'GERANT'] },
  { label: 'Occupation des salles', route: '/agent-suivi/occupation', icon: 'meeting_room', roles: ['AGENT_SUIVI', 'GERANT'] },
  { label: 'Mon profil', route: '/profil', icon: 'account_circle' },
  { label: 'Espace gérant', route: '/gerant/dashboard', icon: 'space_dashboard', roles: ['GERANT'] },
];
