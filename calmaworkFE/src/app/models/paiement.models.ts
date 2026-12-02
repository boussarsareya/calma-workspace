import { Profil } from './auth.models';
import { StatutPaiement, StatutReservation, TypeReservation } from './reservation.models';
import { TypeSalle } from './salle.models';

/** Mode de règlement accepté à l'encaissement (US16). */
export type ModePaiement = 'ESPECES' | 'CARTE';

export interface ModePaiementOption {
  value: ModePaiement;
  label: string;
  hint: string;
  icon: string;
}

export const MODE_PAIEMENT_OPTIONS: readonly ModePaiementOption[] = [
  { value: 'ESPECES', label: 'Espèces', hint: 'Règlement direct au guichet', icon: 'payments' },
  { value: 'CARTE', label: 'Carte', hint: 'Terminal de paiement (TPE)', icon: 'credit_card' },
];

export interface CreatePaiementRequest {
  reservationId: number;
  modePaiement: ModePaiement;
}

export interface Paiement {
  id: number;
  reservationId: number;
  agentId: number;
  agentNomComplet: string;
  montant: number;
  modePaiement: ModePaiement;
  modePaiementLibelle: string;
  datePaiement: string;
  referenceRecu: string;
  devise: string;
}

export interface PaiementCreated {
  message: string;
  paiement: Paiement;
  reservation: {
    id: number;
    statutPaiement: StatutPaiement;
    montantTotal: number | null;
  };
}

export interface RecuPaiement {
  centreNom: string;
  paiementId: number;
  referenceRecu: string;
  datePaiement: string;
  client: {
    nom: string;
    prenom: string;
    email: string;
    profil: Profil | null;
    profilLibelle: string | null;
  } | null;
  reservation: {
    salleNom: string;
    date: string;
    heureDebut: string;
    heureFin: string;
    typeReservation: TypeReservation;
    typeReservationLibelle: string;
    nombreParticipants: number;
  };
  montant: number;
  devise: string;
  modePaiement: ModePaiement;
  modePaiementLibelle: string;
  agentNomComplet: string;
}

export interface ReservationPaiement {
  id: number;
  salleId: number;
  salleNom: string;
  salleType: TypeSalle;
  salleTypeLibelle: string;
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
  clientNom: string | null;
  clientPrenom: string | null;
  clientEmail: string | null;
  clientProfil?: Profil | null;
  clientProfilLibelle?: string | null;
  paiement: Paiement | null;
}
