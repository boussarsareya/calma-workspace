import { Profil, Role } from './auth.models';
import { ModePaiement } from './paiement.models';
import { StatutPaiement, StatutReservation, TypeReservation } from './reservation.models';
import { TypeSalle } from './salle.models';

export interface ReservationSupervision {
  id: number;
  inscrit: InscritSupervision | null;
  salle: SalleSupervision;
  date: string;
  heureDebut: string;
  heureFin: string;
  typeReservation: TypeReservation;
  typeReservationLibelle: string;
  nombreParticipants: number;
  statut: StatutReservation;
  statutPaiement: StatutPaiement;
  montantTotal: number | null;
  devise: string;
  dateCreation: string;
  paiement: PaiementSupervision | null;
}

export interface InscritSupervision {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  profil: Profil | null;
  role: Role;
  actif: boolean;
  dateCreation: string;
}

export interface SalleSupervision {
  id: number;
  nom: string;
  type: TypeSalle;
  typeLibelle: string;
  capacite: number;
  actif: boolean;
}

export interface PaiementSupervision {
  id: number;
  montant: number;
  devise: string;
  modePaiement: ModePaiement;
  modePaiementLibelle: string;
  datePaiement: string;
  referenceRecu: string;
  agent: {
    id: number;
    nom: string;
    prenom: string;
    email: string;
  };
}
