import { TypeSalle } from './salle.models';

/** Règles de réservation d'un type de salle (US06). Heures au format « HH:mm ». */
export interface RegleReservation {
  typeSalle: TypeSalle;
  typeLibelle: string;
  heureOuverture: string;
  heureFermeture: string;
  dureeMaxMinutes: number;
  /** Temps minimal obligatoire entre deux réservations successives d'une même salle. */
  tempsBattementMinutes: number;
  /** true : le type n'a pas encore été paramétré, les valeurs par défaut s'appliquent. */
  parDefaut: boolean;
  updatedAt: string | null;
}

export interface RegleReservationRequest {
  heureOuverture: string;
  heureFermeture: string;
  dureeMaxMinutes: number;
  tempsBattementMinutes: number;
}

/** « HH:mm » -> minutes depuis minuit (null si le format est invalide). */
export function toMinutes(heure: string | null | undefined): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(heure ?? '');
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** 90 -> « 1 h 30 », 240 -> « 4 h », 45 -> « 45 min ». */
export function formatDuree(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) {
    return `${m} min`;
  }
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}
