/** US2 : statuts possibles d'une autorisation parentale. */
export type StatutAutorisation =
  | 'EN_ATTENTE'
  | 'APPROUVEE'
  | 'REFUSEE'
  | 'EXPIREE'
  | 'CRENEAU_INDISPONIBLE'
  | 'ANNULEE';

/** Réponse de GET/PATCH /api/autorisations/public/{token} — infos de la demande d'autorisation. */
export interface AutorisationInfo {
  token: string;
  statut: StatutAutorisation;
  estExpiree: boolean;
  enfantNom: string;
  enfantPrenom: string;
  enfantEmail: string;
  salleNom: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  typeReservation: string;
  emailParent: string;
  tokenExpiration: string;
  dateDecision: string | null;
  commentaire: string | null;
}

export interface DecisionAutorisationRequest {
  decision: 'APPROUVEE' | 'REFUSEE';
  commentaire?: string;
}

/** Ligne de l'historique consultatif (GET /api/reservations/autorisations et /api/gerant/autorisations). */
export interface AutorisationHistorique {
  id: number;
  enfantNom: string;
  enfantPrenom: string;
  salleNom: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  dateDemande: string;
  dateDecision: string | null;
  dateExpiration: string;
  statut: StatutAutorisation;
  statutReservation: 'EN_ATTENTE_AUTORISATION' | 'CONFIRMEE' | 'ANNULEE' | 'TERMINEE';
  commentaire: string | null;
}

export type CouleurStatut = 'warning' | 'success' | 'error' | 'muted' | 'info';

export const STATUT_AUTORISATION_LABELS: Record<StatutAutorisation, { label: string; icon: string; color: CouleurStatut }> = {
  EN_ATTENTE:           { label: 'En attente d\'autorisation', icon: 'hourglass_top', color: 'warning' },
  APPROUVEE:            { label: 'Acceptée par le parent',     icon: 'check_circle',  color: 'success' },
  REFUSEE:              { label: 'Refusée par le parent',      icon: 'cancel',        color: 'error'   },
  EXPIREE:              { label: 'Demande expirée',            icon: 'schedule',      color: 'muted'   },
  CRENEAU_INDISPONIBLE: { label: 'Créneau indisponible',       icon: 'event_busy',    color: 'error'   },
  ANNULEE:              { label: 'Annulée par l\'élève',       icon: 'block',         color: 'muted'   },
};

/**
 * Statut affiché dans l'historique : une demande acceptée dont la réservation est effective est présentée
 * comme « Réservation confirmée » ; sinon le statut de la demande elle-même.
 */
export function statutHistorique(h: AutorisationHistorique): { label: string; icon: string; color: CouleurStatut } {
  if (h.statut === 'APPROUVEE' && (h.statutReservation === 'CONFIRMEE' || h.statutReservation === 'TERMINEE')) {
    return { label: 'Réservation confirmée', icon: 'event_available', color: 'success' };
  }
  return STATUT_AUTORISATION_LABELS[h.statut];
}

export function estDecisionFinale(statut: StatutAutorisation): boolean {
  return statut !== 'EN_ATTENTE';
}

/** Réservation d'un enfant telle que vue depuis le profil parental (GET /api/parent/reservations). */
export interface ParentDemande {
  id: number;
  enfantNom: string;
  enfantPrenom: string;
  enfantEmail: string;
  salleNom: string;
  date: string;
  heureDebut: string;
  heureFin: string;
  typeReservation: string;
  statut: StatutAutorisation;
  statutReservation: 'EN_ATTENTE_AUTORISATION' | 'CONFIRMEE' | 'ANNULEE' | 'TERMINEE';
  decisionPossible: boolean;
  dateDemande: string;
  dateDecision: string | null;
  dateExpiration: string;
  commentaire: string | null;
}
