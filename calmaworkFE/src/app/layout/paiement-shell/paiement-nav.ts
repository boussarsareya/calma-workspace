export interface PaiementNavItem {
  label: string;
  route: string;
  icon: string;
  soon?: boolean;
}

export const PAIEMENT_NAV: readonly PaiementNavItem[] = [
  { label: 'Tableau de bord',  route: '/paiement/dashboard',    icon: 'bar_chart'              },
  { label: 'Paiements',        route: '/paiement/paiements',    icon: 'payments'               },
  { label: 'Réservations',     route: '/paiement/reservations', icon: 'event_note'             },
  { label: 'Abonnements',      route: '/paiement/abonnements',  icon: 'card_membership'        },
  { label: 'Impayés',          route: '/paiement/impayees',     icon: 'notification_important' },
  { label: 'Rapports',         route: '/paiement/rapports',     icon: 'insert_chart'           },
  { label: 'Paramètres',       route: '/paiement/parametres',   icon: 'settings',     soon: true },
  { label: 'Assistance',       route: '/paiement/assistance',   icon: 'help_outline', soon: true },
];
