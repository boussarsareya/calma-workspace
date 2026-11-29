import { RegleReservation } from './regle-reservation.models';
import { Equipement, TypeSalle } from './salle.models';

/**
 * Fiche d'une salle active (US07, GET /api/salles/{id}) : caractéristiques et règles de réservation de son type.
 * La liste (GET /api/salles) renvoie le modèle Salle de salle.models.ts.
 */
export interface SalleDetail {
  id: number;
  nom: string;
  capacite: number;
  type: TypeSalle;
  typeLibelle: string;
  equipements: Equipement[];
  regleReservation: RegleReservation;
}

/**
 * Critères de GET /api/salles/disponibles (US08). date « AAAA-MM-JJ », heures « HH:mm ».
 * Le serveur renvoie les salles libres (modèle Salle), éventuellement aucune.
 */
export interface RechercheDisponibilite {
  date: string;
  heureDebut: string;
  heureFin: string;
  nombrePersonnes: number;
}
