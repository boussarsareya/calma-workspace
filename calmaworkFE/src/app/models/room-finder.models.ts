import { toMinutes } from './regle-reservation.models';
import { Salle, TypeSalle } from './salle.models';
import { Tarif, meilleurTarif } from './tarif.models';

/** Plage horaire « HH:mm ». */
export interface PlageHoraire {
  heureDebut: string;
  heureFin: string;
}

/** Disponibilité d'une salle pour la journée (GET /api/salles/disponibilites, US08). */
export interface SalleDisponibilite {
  salle: Salle;
  regles: { heureOuverture: string; heureFermeture: string; dureeMaxMinutes: number; tempsBattementMinutes: number; pasMinutes: number };
  occupations: PlageHoraire[];
  plagesLibres: PlageHoraire[];
  /** null si aucun tarif n'est défini pour ce type de salle. */
  tarif: Tarif | null;
}

export interface DisponibilitesJour {
  date: string;
  heureMin: string;
  heureMax: string;
  salles: SalleDisponibilite[];
}

/** Créneau recherché, en minutes depuis minuit. */
export interface Selection {
  debut: number;
  fin: number;
}

export interface Criteres {
  participants: number;
  types: TypeSalle[];
  equipements: string[];
}

export type EtatSegment = 'libre' | 'occupe' | 'indisponible';

export interface Segment {
  debut: number;
  fin: number;
  etat: EtatSegment;
}

export type Tri = 'pertinence' | 'disponibilite' | 'prix' | 'capacite';

export const TRI_OPTIONS: readonly { value: Tri; label: string }[] = [
  { value: 'pertinence', label: 'Pertinence' },
  { value: 'disponibilite', label: 'Disponibilité' },
  { value: 'prix', label: 'Prix' },
  { value: 'capacite', label: 'Capacité' },
];

/** Granularité de la sélection sur la frise (alignée sur la grille des créneaux, US13). */
export const PAS_SELECTION = 30;

const m = (h: string): number => toMinutes(h) ?? 0;

export function hhmm(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * Découpe la frise [heureMin, heureMax] d'une salle : libre (réservable), occupé (réservation) et indisponible
 * (fermé, temps de battement, heure passée ou plage trop courte).
 */
export function segments(d: SalleDisponibilite, heureMin: number, heureMax: number): Segment[] {
  const marques: Segment[] = [
    ...d.plagesLibres.map((p) => ({ debut: m(p.heureDebut), fin: m(p.heureFin), etat: 'libre' as const })),
    ...d.occupations.map((p) => ({ debut: m(p.heureDebut), fin: m(p.heureFin), etat: 'occupe' as const })),
  ]
    .map((s) => ({ ...s, debut: Math.max(s.debut, heureMin), fin: Math.min(s.fin, heureMax) }))
    .filter((s) => s.fin > s.debut)
    .sort((a, b) => a.debut - b.debut);

  const result: Segment[] = [];
  let curseur = heureMin;
  for (const s of marques) {
    if (s.debut > curseur) {
      result.push({ debut: curseur, fin: s.debut, etat: 'indisponible' });
    }
    const debut = Math.max(s.debut, curseur);
    if (s.fin > debut) {
      result.push({ ...s, debut });
      curseur = s.fin;
    }
  }
  if (curseur < heureMax) {
    result.push({ debut: curseur, fin: heureMax, etat: 'indisponible' });
  }
  return result;
}

/** Vrai si le créneau tient dans une plage libre et respecte la durée maximale du type. */
export function estLibre(d: SalleDisponibilite, s: Selection): boolean {
  if (s.fin <= s.debut || s.fin - s.debut > d.regles.dureeMaxMinutes) {
    return false;
  }
  return d.plagesLibres.some((p) => m(p.heureDebut) <= s.debut && s.fin <= m(p.heureFin));
}

/** Critères de la salle elle-même (indépendants de l'heure) : capacité, type, équipements. */
export function correspond(d: SalleDisponibilite, c: Criteres): boolean {
  const noms = new Set(d.salle.equipements.map((e) => normaliser(e.nom)));
  return (
    d.salle.capacite >= c.participants &&
    (c.types.length === 0 || c.types.includes(d.salle.type)) &&
    c.equipements.every((e) => noms.has(normaliser(e)))
  );
}

export function prixEstime(d: SalleDisponibilite, minutes: number): number | null {
  if (!d.tarif || d.tarif.tarifHoraire == null || d.tarif.tarifJournalier == null || minutes <= 0) {
    return null;
  }
  return meilleurTarif(d.tarif.tarifHoraire, d.tarif.tarifJournalier, minutes).montant;
}

export function minutesLibres(d: SalleDisponibilite): number {
  return d.plagesLibres.reduce((s, p) => s + m(p.heureFin) - m(p.heureDebut), 0);
}

/**
 * Pertinence : la salle la plus ajustée au groupe (le moins de places perdues), puis la moins chère,
 * puis la plus disponible. La première est le « meilleur choix ».
 */
export function trier(salles: SalleDisponibilite[], tri: Tri, participants: number, minutes: number): SalleDisponibilite[] {
  const prix = (d: SalleDisponibilite) => prixEstime(d, minutes) ?? Number.POSITIVE_INFINITY;
  const pertinence = (a: SalleDisponibilite, b: SalleDisponibilite) =>
    a.salle.capacite - participants - (b.salle.capacite - participants) || prix(a) - prix(b) || minutesLibres(b) - minutesLibres(a);
  const comparateurs: Record<Tri, (a: SalleDisponibilite, b: SalleDisponibilite) => number> = {
    pertinence,
    disponibilite: (a, b) => minutesLibres(b) - minutesLibres(a) || pertinence(a, b),
    prix: (a, b) => prix(a) - prix(b) || pertinence(a, b),
    capacite: (a, b) => a.salle.capacite - b.salle.capacite || pertinence(a, b),
  };
  return [...salles].sort(comparateurs[tri]);
}

export interface Alternative {
  salle: SalleDisponibilite;
  selection: Selection;
}

/**
 * Créneaux de même durée les plus proches de celui demandé, dans les salles qui correspondent aux critères
 * (le créneau demandé lui-même est exclu). Au plus `max`, triés par proximité (à égalité, après avant avant).
 */
export function alternatives(salles: SalleDisponibilite[], s: Selection, max = 3): Alternative[] {
  const duree = s.fin - s.debut;
  const candidats: (Alternative & { distance: number })[] = [];
  for (const d of salles) {
    if (duree > d.regles.dureeMaxMinutes) {
      continue;
    }
    for (const p of d.plagesLibres) {
      const debutPlage = m(p.heureDebut);
      const finPlage = m(p.heureFin);
      if (finPlage - debutPlage < duree) {
        continue;
      }
      const debut = Math.min(Math.max(s.debut, debutPlage), finPlage - duree);
      if (debut !== s.debut) {
        candidats.push({ salle: d, selection: { debut, fin: debut + duree }, distance: Math.abs(debut - s.debut) });
      }
    }
  }
  const vus = new Set<number>();
  return candidats
    // À distance égale, le créneau qui suit l'heure demandée passe avant celui qui la précède
    .sort((a, b) =>
      a.distance - b.distance ||
      Number(a.selection.debut < s.debut) - Number(b.selection.debut < s.debut) ||
      a.selection.debut - b.selection.debut ||
      a.salle.salle.capacite - b.salle.salle.capacite)
    .filter((c) => !vus.has(c.selection.debut) && vus.add(c.selection.debut))
    .slice(0, max)
    .map(({ salle, selection }) => ({ salle, selection }));
}

/** Première disponibilité de même durée à partir de l'heure demandée (ou la plus proche avant, à défaut). */
export function prochaineDisponibilite(salles: SalleDisponibilite[], s: Selection): Alternative | null {
  const toutes = alternatives(salles, s, Number.MAX_SAFE_INTEGER);
  const apres = toutes.filter((a) => a.selection.debut >= s.debut).sort((a, b) => a.selection.debut - b.selection.debut);
  return apres[0] ?? toutes[0] ?? null;
}

/** Salles libres sur le créneau mais écartées par le type ou les équipements, de la plus petite à la plus grande. */
export function sallesProches(toutes: SalleDisponibilite[], c: Criteres, s: Selection, max = 2): SalleDisponibilite[] {
  return toutes
    .filter((d) => d.salle.capacite >= c.participants && !correspond(d, c) && estLibre(d, s))
    .sort((a, b) => a.salle.capacite - b.salle.capacite)
    .slice(0, max);
}

function normaliser(nom: string): string {
  return nom.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
