/** US18 : un créneau réservé dans le planning du jour. */
export interface PlanningCreneau {
  reservationId: number;
  heureDebut: string;
  heureFin: string;
  typeReservation: 'INDIVIDUELLE' | 'GROUPE';
  nombreParticipants: number;
  inscritNom: string;
  inscritEmail: string;
  inscritProfil: string | null;
  statutPaiement: 'EN_ATTENTE' | 'PAYE';
}

/** US18 : une salle avec ses créneaux réservés du jour. */
export interface SallePlanning {
  salleId: number;
  salleNom: string;
  salleType: string;
  salleTypeLibelle: string;
  capacite: number;
  creneaux: PlanningCreneau[];
}

/** US19 : état d'occupation actuel d'une salle active. */
export interface SalleOccupation {
  salleId: number;
  salleNom: string;
  salleType: string;
  salleTypeLibelle: string;
  capacite: number;
  statut: 'OCCUPEE' | 'RESERVATION_A_VENIR' | 'LIBRE';
  // Réservation en cours (OCCUPEE)
  reservationIdActuelle: number | null;
  inscritNomActuel: string | null;
  heureDebutActuelle: string | null;
  heureFinActuelle: string | null;
  // Prochaine réservation (RESERVATION_A_VENIR)
  reservationIdProchain: number | null;
  inscritNomProchain: string | null;
  heureDebutProchaine: string | null;
  heureFinProchaine: string | null;
}

export const OCCUPATION_LABELS: Record<string, string> = {
  OCCUPEE: 'Occupée',
  RESERVATION_A_VENIR: 'Réservation à venir',
  LIBRE: 'Libre',
};

export const PROFIL_LABELS: Record<string, string> = {
  ETUDIANT: 'Étudiant',
  ELEVE_SECONDAIRE: 'Élève secondaire',
  DEVELOPPEUR: 'Développeur',
  ENTREPRENEUR: 'Entrepreneur',
};
