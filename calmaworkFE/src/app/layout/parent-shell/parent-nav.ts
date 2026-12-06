export interface ParentNavItem {
  label: string;
  route: string;
  icon: string;
  soon?: boolean;
}

export const PARENT_NAV: readonly ParentNavItem[] = [
  { label: 'Tableau de bord',    route: '/parent/dashboard',      icon: 'dashboard'           },
  { label: 'Autorisations',      route: '/parent/autorisations',  icon: 'family_restroom'     },
  { label: 'Mon profil',         route: '/parent/profil',         icon: 'manage_accounts'     },
];
