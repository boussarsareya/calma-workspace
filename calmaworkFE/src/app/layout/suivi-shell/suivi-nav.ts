/** Entrées du menu latéral de l'espace agent de suivi. */
export interface SuiviNavItem {
  label: string;
  route: string;
  icon: string;
  soon?: boolean;
}

export const SUIVI_NAV: readonly SuiviNavItem[] = [
  { label: 'Tableau de bord', route: '/suivi/dashboard', icon: 'space_dashboard' },
  { label: 'Planning du jour',  route: '/suivi/planning',   icon: 'today' },
  { label: 'Check-in / Présences', route: '/suivi/check-in', icon: 'qr_code_scanner' },
  { label: 'Suivi des salles',  route: '/suivi/occupation', icon: 'meeting_room' },
  { label: 'Alertes',           route: '/suivi/alertes',    icon: 'notifications', soon: true },
  { label: 'Rapports',          route: '/suivi/rapports',   icon: 'insert_chart',  soon: true },
  { label: 'Mon profil',        route: '/suivi/profil',     icon: 'account_circle' },
];
