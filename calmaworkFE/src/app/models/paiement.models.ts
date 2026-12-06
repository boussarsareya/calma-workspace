export type ModePaiement = 'ESPECES' | 'CARTE' | 'EN_LIGNE';

export const MODE_PAIEMENT_LABELS: Record<ModePaiement, string> = {
  ESPECES: 'Espèces',
  CARTE:   'Carte bancaire',
  EN_LIGNE: 'Paiement en ligne (historique)',
};

export interface ReservationAEncaisser {
  id: number;
  salleNom: string;
  salleTypeLibelle: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  inscritNom: string;
  inscritEmail: string;
  montantTotal: number | null;
  devise: string;
}

/** US20 : réservation non annulée en attente de paiement (relance). */
export interface ReservationImpayee {
  id: number;
  salleNom: string;
  salleTypeLibelle: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  inscritNom: string;
  inscritPrenom: string;
  inscritEmail: string;
  inscritProfil: string | null;
  montantTotal: number | null;
  devise: string;
}

export interface EnregistrerPaiementRequest {
  reservationId: number;
  modePaiement: ModePaiement;
}

export interface PaiementResponse {
  id: number;
  reservationId: number;
  salleNom: string;
  inscritNom: string;
  montant: number;
  modePaiement: ModePaiement;
  datePaiement: string;
  referenceRecu: string;
}

/** US17 : données complètes d'un reçu de paiement (JSON de l'API). */
export interface RecuData {
  paiementId: number;
  referenceRecu: string;
  datePaiement: string;
  modePaiement: ModePaiement;
  agentNom: string;
  reservationId: number;
  inscritNom: string;
  inscritEmail: string;
  inscritProfil: string | null;
  salleNom: string;
  salleTypeLibelle: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  typeReservation: string;
  nombreParticipants: number;
  montant: number;
  devise: string;
}

/** US17 : entrée de l'historique des paiements. */
export interface PaiementHistorique {
  paiementId: number;
  referenceRecu: string;
  datePaiement: string;
  modePaiement: ModePaiement;
  reservationId: number;
  salleNom: string;
  inscritNom: string;
  inscritEmail: string;
  montant: number;
  devise: string;
}
