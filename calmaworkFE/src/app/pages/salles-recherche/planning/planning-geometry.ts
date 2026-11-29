import { toMinutes } from '../../../models/regle-reservation.models';
import { Plage } from '../../../models/planning.models';

/**
 * Géométrie du calendrier des disponibilités (fonctions pures, testées) : conversion minutes -> pixels,
 * graduations, créneaux sélectionnables. Aucune règle métier ici : les plages libres viennent du serveur.
 */

/** Pas de la grille et durée minimale d'une sélection (minutes). */
export const PAS_MINUTES = 30;
/** Hauteur d'une demi-heure : au moins 44 px pour une cible tactile confortable. */
export const HAUTEUR_PAS_PX = 48;
export const PX_PAR_MINUTE = HAUTEUR_PAS_PX / PAS_MINUTES;

/** « HH:mm » -> minutes depuis minuit ; « 24:00 » (fin de journée) est accepté. */
export function minutesDe(heure: string): number {
  if (heure === '24:00') {
    return 24 * 60;
  }
  const m = toMinutes(heure);
  if (m === null) {
    throw new Error(`Heure invalide : ${heure}`);
  }
  return m;
}

/** Minutes depuis minuit -> « HH:mm ». */
export function formatHeure(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface Position {
  top: number;
  height: number;
}

/** Position verticale d'une plage dans la plage affichée ; null si elle est entièrement hors de l'affichage. */
export function positionner(plage: Plage, affichage: Plage): Position | null {
  const debutAffichage = minutesDe(affichage.debut);
  const debut = Math.max(minutesDe(plage.debut), debutAffichage);
  const fin = Math.min(minutesDe(plage.fin), minutesDe(affichage.fin));
  if (fin <= debut) {
    return null;
  }
  return { top: (debut - debutAffichage) * PX_PAR_MINUTE, height: (fin - debut) * PX_PAR_MINUTE };
}

/** Hauteur totale de la grille. */
export function hauteurTotale(affichage: Plage): number {
  return (minutesDe(affichage.fin) - minutesDe(affichage.debut)) * PX_PAR_MINUTE;
}

export interface Graduation {
  minutes: number;
  libelle: string;
  /** true : repère à l'heure pleine (trait plus marqué, libellé affiché). */
  heurePleine: boolean;
  top: number;
}

/** Graduations toutes les 30 minutes, de l'ouverture à la fermeture affichées (fin exclue). */
export function graduations(affichage: Plage): Graduation[] {
  const debut = minutesDe(affichage.debut);
  const fin = minutesDe(affichage.fin);
  const premiere = Math.ceil(debut / PAS_MINUTES) * PAS_MINUTES;
  const result: Graduation[] = [];
  for (let m = premiere; m < fin; m += PAS_MINUTES) {
    result.push({ minutes: m, libelle: formatHeure(m), heurePleine: m % 60 === 0, top: (m - debut) * PX_PAR_MINUTE });
  }
  return result;
}

/** Zones fermées d'une salle (avant son ouverture, après sa fermeture) dans la plage affichée. */
export function zonesFermees(ouverture: string, fermeture: string, affichage: Plage): Plage[] {
  const zones: Plage[] = [];
  if (minutesDe(ouverture) > minutesDe(affichage.debut)) {
    zones.push({ debut: affichage.debut, fin: ouverture });
  }
  if (minutesDe(fermeture) < minutesDe(affichage.fin)) {
    zones.push({ debut: fermeture, fin: affichage.fin });
  }
  return zones;
}

/** Créneaux de 30 min proposés dans une plage libre, à partir de son début. */
export function creneauxDeLaPlage(plage: Plage): Plage[] {
  const fin = minutesDe(plage.fin);
  const result: Plage[] = [];
  for (let m = minutesDe(plage.debut); m + PAS_MINUTES <= fin; m += PAS_MINUTES) {
    result.push({ debut: formatHeure(m), fin: formatHeure(m + PAS_MINUTES) });
  }
  return result;
}

/** Heures de début possibles dans une plage libre (pas de 30 min), sans celles déjà passées. */
export function debutsPossibles(plage: Plage, pasAvant: number | null): string[] {
  return creneauxDeLaPlage(plage)
    .map((c) => c.debut)
    .filter((d) => pasAvant === null || minutesDe(d) >= pasAvant);
}

/** Heures de fin possibles : pas de 30 min, dans la plage libre et dans la durée maximale de la règle. */
export function finsPossibles(debut: string, plage: Plage, dureeMaxMinutes: number): string[] {
  const d = minutesDe(debut);
  const limite = Math.min(minutesDe(plage.fin), d + dureeMaxMinutes);
  const result: string[] = [];
  for (let m = d + PAS_MINUTES; m <= limite; m += PAS_MINUTES) {
    result.push(formatHeure(m));
  }
  return result;
}

/** Minutes écoulées aujourd'hui si la date affichée est aujourd'hui (créneaux passés), null sinon. */
export function minutesPasseesSiAujourdhui(date: string, maintenant: Date): number | null {
  const pad = (n: number) => String(n).padStart(2, '0');
  const aujourdhui = `${maintenant.getFullYear()}-${pad(maintenant.getMonth() + 1)}-${pad(maintenant.getDate())}`;
  return date === aujourdhui ? maintenant.getHours() * 60 + maintenant.getMinutes() : null;
}

/** Date « AAAA-MM-JJ » décalée de n jours (calcul en date locale, sans fuseau). */
export function decalerDate(date: string, jours: number): string {
  const [a, m, j] = date.split('-').map(Number);
  const d = new Date(a, m - 1, j + jours);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** « jeudi 3 décembre 2026 ». */
export function dateLongue(date: string): string {
  const [a, m, j] = date.split('-').map(Number);
  return new Date(a, m - 1, j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
