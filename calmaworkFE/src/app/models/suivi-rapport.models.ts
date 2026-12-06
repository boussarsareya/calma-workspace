export type SeveriteAlerte = 'HAUTE' | 'MOYENNE' | 'INFO';
export type TypeAlerte =
  | 'RETARD' | 'ABSENT' | 'ARRIVEE_IMMINENTE' | 'AUTORISATION_EN_ATTENTE' | 'PAIEMENT_EN_ATTENTE';

/** GET /api/suivi/alertes : alertes du jour calculées par le serveur. */
export interface SuiviAlerte {
  type: TypeAlerte;
  severite: SeveriteAlerte;
  titre: string;
  message: string;
  reservationId: number;
  salleNom: string;
  inscritNom: string;
  date: string;
  heureDebut: string;
  heureFin: string;
}

export interface RapportSalleLigne {
  salleId: number;
  salleNom: string;
  reservations: number;
  heuresReservees: number;
  arrivees: number;
  absents: number;
}

export interface RapportJourLigne {
  date: string;
  reservations: number;
  arrivees: number;
  absents: number;
}

/** GET /api/suivi/rapports?debut=&fin= */
export interface SuiviRapport {
  debut: string;
  fin: string;
  reservations: number;
  confirmees: number;
  terminees: number;
  annulees: number;
  enAttenteAutorisation: number;
  arrivees: number;
  absents: number;
  tauxPresence: number | null;
  heuresReservees: number;
  parSalle: RapportSalleLigne[];
  parJour: RapportJourLigne[];
}
