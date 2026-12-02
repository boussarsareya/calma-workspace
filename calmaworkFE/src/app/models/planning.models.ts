import { Profil } from './auth.models';
import { StatutPaiement, TypeReservation } from './reservation.models';
import { TypeSalle } from './salle.models';

/** Réponse de GET /api/planning/jour (US18). */
export interface PlanningJour {
  date: string;
  salles: SallePlanning[];
}

export interface SallePlanning {
  salleId: number;
  salleNom: string;
  typeSalle: TypeSalle;
  typeSalleLibelle: string;
  capacite: number;
  creneaux: CreneauPlanning[];
}

export interface CreneauPlanning {
  reservationId: number;
  heureDebut: string;
  heureFin: string;
  typeReservation: TypeReservation;
  typeReservationLibelle: string;
  nombreParticipants: number;
  inscrit: InscritPlanning | null;
  statutPaiement: StatutPaiement;
}

export interface InscritPlanning {
  nom: string;
  prenom: string;
  profil: Profil | null;
  profilLibelle: string | null;
  email: string;
}
