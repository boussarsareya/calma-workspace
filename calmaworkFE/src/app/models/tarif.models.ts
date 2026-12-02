import { TypeSalle } from './salle.models';

export type ModeTarif = 'HORAIRE' | 'JOURNALIER';

/** Tarifs d'un type de salle (US14). `configure = false` : aucun tarif défini (montants null). */
export interface Tarif {
  typeSalle: TypeSalle;
  typeLibelle: string;
  tarifHoraire: number | null;
  tarifJournalier: number | null;
  devise: string;
  configure: boolean;
  updatedAt: string | null;
}

export interface TarifRequest {
  tarifHoraire: number;
  tarifJournalier: number;
}

/**
 * Même règle que TarifService.calculerMeilleurTarif côté serveur : coût horaire proportionnel à la durée,
 * plafonné au tarif journalier (le plus avantageux pour le client), arrondi au millime.
 */
export function meilleurTarif(
  tarifHoraire: number,
  tarifJournalier: number,
  dureeMinutes: number,
): { montant: number; mode: ModeTarif } {
  const horaire = Math.round(((dureeMinutes / 60) * tarifHoraire) * 1000) / 1000;
  return tarifJournalier < horaire ? { montant: tarifJournalier, mode: 'JOURNALIER' } : { montant: horaire, mode: 'HORAIRE' };
}

/** 12.5 -> « 12,500 DT » (3 décimales : millimes). */
export function formatMontant(montant: number, devise = 'TND'): string {
  const valeur = montant.toLocaleString('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  return `${valeur} ${devise === 'TND' ? 'DT' : devise}`;
}
