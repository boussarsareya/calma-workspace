export type EtatOccupation = 'OCCUPEE' | 'RESERVATION_A_VENIR' | 'LIBRE';

export interface OccupationActuelle {
  salles: SalleOccupation[];
}

export interface SalleOccupation {
  salleId: number;
  salleNom: string;
  etat: EtatOccupation;
  seanceEnCours: SeanceOccupation | null;
  prochaineReservation: SeanceOccupation | null;
}

export interface SeanceOccupation {
  nomInscrit: string | null;
  heureDebut: string;
  heureFin: string;
}
