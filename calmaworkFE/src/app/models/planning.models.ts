import { RegleReservation } from './regle-reservation.models';
import { Equipement, TypeSalle } from './salle.models';

/** Créneau [debut, fin[ au format « HH:mm » du jour affiché. */
export interface Plage {
  debut: string;
  fin: string;
}

/** Planning d'une salle active (GET /api/salles/planning, US08 calendrier). Aucune donnée personnelle. */
export interface SallePlanning {
  id: number;
  nom: string;
  capacite: number;
  type: TypeSalle;
  typeLibelle: string;
  equipements: Equipement[];
  /** Règle effective du type : horaires, durée maximale, temps de battement. */
  regle: RegleReservation;
  occupations: Plage[];
  /** Temps de battement avant / après les réservations, bornés aux horaires d'ouverture. */
  blocagesBattement: Plage[];
  /** Plages continues où une réservation est possible (calculées par le serveur). */
  creneauxLibres: Plage[];
}

export interface Planning {
  date: string;
  /** De l'ouverture la plus tôt à la fermeture la plus tardive des types affichés. */
  plageAffichage: Plage;
  salles: SallePlanning[];
}

export interface PlanningCriteres {
  date: string;
  nombrePersonnes?: number | null;
  type?: TypeSalle | '';
}

/** Créneau choisi dans le calendrier, à l'intérieur d'une plage libre. */
export interface SelectionCreneau {
  salle: SallePlanning;
  date: string;
  plage: Plage;
  debut: string;
  fin: string;
}
