/**
 * Contenu éditorial de la page d'accueil publique. Les salles et tarifs sont chargés depuis l'API.
 */

export interface SiteLink {
  label: string;
  /** Ancre de la page d'accueil (sans #). */
  fragment: string;
}

export const SITE_LINKS: readonly SiteLink[] = [
  { label: 'Accueil', fragment: 'accueil' },
  { label: 'Salles', fragment: 'salles' },
  { label: 'À propos', fragment: 'a-propos' },
  { label: 'Tarifs', fragment: 'tarifs' },
  { label: 'Contact', fragment: 'contact' },
];

export interface Benefit {
  icon: string;
  title: string;
  text: string;
}

export const BENEFITS: readonly Benefit[] = [
  { icon: 'bolt', title: 'Réservation rapide', text: 'Réservez en quelques clics.' },
  { icon: 'verified_user', title: 'Espace sécurisé', text: 'Vos données protégées.' },
  { icon: 'groups', title: 'Collaboration facilitée', text: 'Travaillez ensemble.' },
  { icon: 'support_agent', title: 'Support dédié', text: 'Nous sommes là pour vous.' },
];

export interface Step {
  icon: string;
  title: string;
  text: string;
}

export const STEPS: readonly Step[] = [
  { icon: 'search', title: 'Rechercher', text: 'Trouvez la salle idéale.' },
  { icon: 'event_available', title: 'Choisir un créneau', text: 'Vérifiez la disponibilité.' },
  { icon: 'task_alt', title: 'Confirmer', text: 'Votre réservation est prête !' },
];

export const CONTACT = {
  phone: '+216 71 123 456',
  phoneHref: 'tel:+21671123456',
  email: 'contact@calma.tn',
  city: 'Tunis, Tunisie',
} as const;

/** Horaires d'ouverture par défaut (US06) : servent à l'indicateur « Ouvert maintenant ». */
export const OPENING = { open: 8, close: 20 } as const;
