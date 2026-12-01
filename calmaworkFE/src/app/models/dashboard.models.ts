/** Réponse de GET /api/gerant/dashboard : chiffres calculés sur les données réelles. */
export type Periode = '7J' | '30J' | '3M';

export interface Compteurs {
  total: number;
  actifs: number;
}

export interface DashboardPoint {
  debut: string;
  libelle: string;
  reservations: number;
}

export type ActiviteType = 'RESERVATION' | 'AGENT' | 'SALLE' | 'REGLE';

export interface Activite {
  type: ActiviteType;
  message: string;
  date: string;
}

export interface Dashboard {
  agents: Compteurs;
  salles: Compteurs;
  reservations: {
    total: number;
    ceMois: number;
    moisPrecedent: number;
    /** null : les réservations n'ont pas encore de statut dans le modèle. */
    enAttente: number | null;
  };
  occupation: {
    sallesActives: number;
    sallesOccupees: number;
    sallesDisponibles: number;
    /** Pourcentage 0-100, null s'il n'y a aucune salle active. */
    taux: number | null;
  };
  evolution: {
    periode: Periode;
    granularite: 'JOUR' | 'SEMAINE';
    points: DashboardPoint[];
  };
  activites: Activite[];
}

export const PERIODE_OPTIONS: readonly { value: Periode; label: string }[] = [
  { value: '7J', label: '7 jours' },
  { value: '30J', label: '30 jours' },
  { value: '3M', label: '3 mois' },
];

export const ACTIVITE_ICONS: Record<ActiviteType, string> = {
  RESERVATION: 'event_available',
  AGENT: 'person_add',
  SALLE: 'meeting_room',
  REGLE: 'tune',
};

/** « il y a 5 min », « il y a 3 h », « il y a 2 j », sinon la date. */
export function depuis(dateIso: string, now: Date = new Date()): string {
  const diff = Math.max(0, now.getTime() - new Date(dateIso).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'à l\'instant';
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.floor(h / 24);
  if (j < 30) return `il y a ${j} j`;
  return new Date(dateIso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}
