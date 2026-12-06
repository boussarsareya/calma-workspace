import { StatutReservation, TypeReservation } from './reservation.models';

export type StatutPresence = 'PRESENT' | 'EN_ATTENTE' | 'ABSENT' | 'NON_CONFIRMEE' | 'REFUSEE';

export interface CheckInScan {
  peutConfirmer: boolean;
  message: string;
  reservationId: number;
  inscritNom: string;
  salleId: number;
  salleNom: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  typeReservation: TypeReservation;
  nombreParticipants: number;
  statutReservation: StatutReservation;
  statutPresence: StatutPresence;
  heureArrivee: string | null;
  agentNom: string | null;
  token?: string;
}

export interface CheckInReservation {
  reservationId: number;
  inscritNom: string;
  salleId: number;
  salleNom: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  typeReservation: TypeReservation;
  nombreParticipants: number;
  statutReservation: StatutReservation;
  statutPresence: StatutPresence;
  heureArrivee: string | null;
  agentNom: string | null;
}

export interface CheckInDashboard {
  date: string;
  reservationsPrevues: number;
  arrivees: number;
  enAttente: number;
  absents: number;
  reservations: CheckInReservation[];
}
