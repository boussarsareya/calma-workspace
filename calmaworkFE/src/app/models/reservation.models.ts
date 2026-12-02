import { TypeSalle } from './salle.models';
import { ModeTarif } from './tarif.models';

/** US09 : individuelle (1 participant) ou en groupe (2 participants minimum, capacité de la salle maximum). */
export type TypeReservation = 'INDIVIDUELLE' | 'GROUPE';
export type StatutReservation = 'CONFIRMEE' | 'ANNULEE' | 'TERMINEE';
export type StatutPaiement = 'EN_ATTENTE' | 'PAYE';

export interface TypeReservationOption {
  value: TypeReservation;
  label: string;
  hint: string;
  icon: string;
}

export const TYPE_RESERVATION_OPTIONS: readonly TypeReservationOption[] = [
  { value: 'INDIVIDUELLE', label: 'Individuelle', hint: 'Révision ou tâche personnelle', icon: 'person' },
  { value: 'GROUPE', label: 'En groupe', hint: 'Réunion ou formation', icon: 'groups' },
];

/** Corps de POST /api/reservations. Date « YYYY-MM-DD », heures « HH:mm ». */
export interface CreateReservationRequest {
  salleId: number;
  date: string;
  heureDebut: string;
  heureFin: string;
  typeReservation: TypeReservation;
  /** Ignoré (forcé à 1) par le serveur pour une réservation individuelle. */
  nombreParticipants: number | null;
}

export interface Reservation {
  id: number;
  userId: number;
  salleId: number;
  salleNom: string;
  salleType: TypeSalle;
  salleTypeLibelle: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  typeReservation: TypeReservation;
  nombreParticipants: number;
  statut: StatutReservation;
  statutPaiement: StatutPaiement;
  montantTotal: number | null;
  createdAt: string;
}

/** Réponse 201 : message de confirmation prêt à afficher + détail. */
export interface ReservationCreated {
  message: string;
  reservation: Reservation;
}

/** Réponse de GET /api/reservations/me (US12). */
export interface MesReservations {
  /** Fin dans le futur et non annulées, de la plus proche à la plus lointaine. */
  aVenir: Reservation[];
  /** Fin atteinte ou annulées, de la plus récente à la plus ancienne. */
  passees: Reservation[];
}

export const STATUT_RESERVATION_LABELS: Record<StatutReservation, { label: string; icon: string }> = {
  CONFIRMEE: { label: 'Confirmée', icon: 'check_circle' },
  TERMINEE: { label: 'Terminée', icon: 'task_alt' },
  ANNULEE: { label: 'Annulée', icon: 'cancel' },
};

export const STATUT_PAIEMENT_LABELS: Record<StatutPaiement, { label: string; icon: string }> = {
  EN_ATTENTE: { label: 'Paiement en attente', icon: 'hourglass_top' },
  PAYE: { label: 'Payé', icon: 'paid' },
};

/** US13 : réponse de GET /api/salles/{id}/creneaux-valides. Heures « HH:mm ». */
export interface CreneauxValides {
  salleId: number;
  salleNom: string;
  salleTypeLibelle: string;
  capacite: number;
  date: string;
  participants: number;
  regles: {
    heureOuverture: string;
    heureFermeture: string;
    dureeMaxMinutes: number;
    tempsBattementMinutes: number;
    /** Granularité de la grille des créneaux. */
    pasMinutes: number;
  };
  /** Périodes entièrement libres (temps de battement déjà retiré). */
  plagesLibres: { heureDebut: string; heureFin: string }[];
  /** Débuts réservables, chacun avec ses heures de fin autorisées. */
  creneaux: { heureDebut: string; heuresFin: string[] }[];
}

/** US13 : réponse 200 de POST /api/reservations/validate-slot (sinon 400 / 409 comme la création). */
export interface ValidationCreneau {
  valide: boolean;
  message: string;
  nombreParticipants: number;
}

/** « 2030-03-15 » -> « Vendredi 15 mars 2030 » (date locale, sans décalage de fuseau). */
export function formatDateFr(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const label = new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** US15 : récapitulatif et calcul du prix avant confirmation (POST /api/reservations/preview). */
export interface ReservationPreview {
  salleId: number;
  salleNom: string;
  salleType: TypeSalle;
  salleTypeLibelle: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  dureeMinutes: number;
  typeReservation: TypeReservation;
  nombreParticipants: number;
  tarifConfigure: boolean;
  tarifHoraire: number | null;
  tarifJournalier: number | null;
  coutHoraire: number | null;
  montantTotal: number | null;
  tarifApplique: ModeTarif | null;
  economie: number | null;
  devise: string;
}
