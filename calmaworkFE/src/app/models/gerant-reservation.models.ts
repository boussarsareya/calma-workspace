import { StatutPaiement, StatutReservation, TypeReservation } from './reservation.models';
import { TypeSalle } from './salle.models';

/** Réservation vue du gérant (GET /api/gerant/reservations). */
export interface GerantReservation {
  id: number;
  userId: number | null;
  inscritNom: string;
  inscritEmail: string;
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
