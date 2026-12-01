/**
 * Contenu de la page d'accueil publique. Les salles et tarifs sont des contenus vitrine : ils seront remplacés
 * par les données de l'API publique des salles quand la recherche de disponibilités (US08) existera.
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

export interface RoomOffer {
  id: string;
  name: string;
  capacity: number;
  /** Usage idéal, une phrase. */
  description: string;
  pricePerHour: number;
  image: string;
  imageAlt: string;
  /** Points forts affichés sous forme de puces. */
  features: string[];
  available: boolean;
}

export const ROOMS: readonly RoomOffer[] = [
  {
    id: 'creative',
    name: 'Salle Créative',
    capacity: 8,
    description: 'Idéale pour le brainstorming et les réunions créatives.',
    pricePerHour: 20,
    image: 'images/IMG_2315.JPG',
    imageAlt: 'Petite salle aux murs bleu marine, bureau en bois clair et fauteuils gris',
    features: ['Écran', 'Tableau blanc', 'Wi-Fi'],
    available: true,
  },
  {
    id: 'collaborative',
    name: 'Salle Collaborative',
    capacity: 20,
    description: 'Pensée pour le travail d\'équipe et les projets collaboratifs.',
    pricePerHour: 35,
    image: 'images/IMG_2318.JPG',
    imageAlt: 'Espace de travail en îlots avec écrans, plafond en bois et jardinières',
    features: ['Postes équipés', 'Visioconférence', 'Wi-Fi'],
    available: true,
  },
  {
    id: 'conference',
    name: 'Salle Conférence',
    capacity: 50,
    description: 'Pour vos présentations et événements professionnels.',
    pricePerHour: 70,
    image: 'images/IMG_2317.JPG',
    imageAlt: 'Salle de conférence avec grande table, écran mural et éclairage linéaire',
    features: ['Projecteur', 'Écran mural', 'Climatisation'],
    available: true,
  },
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
