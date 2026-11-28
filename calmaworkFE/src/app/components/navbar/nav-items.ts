import { Role } from '../../models/auth.models';

export interface NavItem {
  label: string;
  route: string;
  icon: string;
  /** Rôles autorisés à voir le lien ; absent = tout utilisateur connecté. */
  roles?: Role[];
}

/**
 * Liens de la barre de navigation pour un utilisateur connecté.
 * Ajouter ici les entrées des futures fonctionnalités, par exemple :
 *   { label: 'Salles', route: '/salles', icon: 'meeting_room' },
 *   { label: 'Disponibilités', route: '/disponibilites', icon: 'event_available' },
 *   { label: 'Gestion des salles', route: '/gestion/salles', icon: 'tune', roles: ['GERANT'] },
 * (la route doit exister dans app.routes.ts, avec authGuard).
 */
export const NAV_ITEMS: readonly NavItem[] = [{ label: 'Accueil', route: '/accueil', icon: 'home' }];
