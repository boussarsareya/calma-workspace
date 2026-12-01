/** Entrées du menu latéral de l'espace gérant. */
export interface AdminNavItem {
  label: string;
  route: string;
  icon: string;
  /** Fonctionnalité pas encore développée : la page indique « Bientôt disponible ». */
  soon?: boolean;
}

export const ADMIN_NAV: readonly AdminNavItem[] = [
  { label: 'Dashboard', route: '/gerant/dashboard', icon: 'space_dashboard' },
  { label: 'Gestion des agents', route: '/gerant/agents', icon: 'manage_accounts' },
  { label: 'Gestion des salles', route: '/gerant/salles', icon: 'meeting_room' },
  { label: 'Réservations', route: '/gerant/reservations', icon: 'event_note', soon: true },
  { label: 'Règles de réservation', route: '/gerant/regles', icon: 'rule' },
  { label: 'Tarification', route: '/gerant/tarifs', icon: 'sell' },
  { label: 'Rapports', route: '/gerant/rapports', icon: 'insert_chart', soon: true },
  { label: 'Mon profil', route: '/gerant/profil', icon: 'account_circle' },
  { label: 'Paramètres', route: '/gerant/parametres', icon: 'settings', soon: true },
];
