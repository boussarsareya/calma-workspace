/** Clés stables des types de salle (référencées par les règles et les tarifs : ne jamais s'appuyer sur le libellé). */
export type TypeSalle = 'SALLE_INDIVIDUELLE' | 'SALLE_REVISION' | 'SALLE_REUNION' | 'SALLE_FORMATION_GROUPE';

export interface TypeSalleOption {
  value: TypeSalle;
  label: string;
}

export const TYPE_SALLE_OPTIONS: readonly TypeSalleOption[] = [
  { value: 'SALLE_INDIVIDUELLE', label: 'Salle individuelle' },
  { value: 'SALLE_REVISION', label: 'Salle de révision' },
  { value: 'SALLE_REUNION', label: 'Salle de réunion' },
  { value: 'SALLE_FORMATION_GROUPE', label: 'Salle de formation de groupe' },
];

export interface Equipement {
  id: number;
  nom: string;
}

export interface SallePhoto {
  id: number;
  salleId: number;
  url: string;
  nomFichier: string;
  typeMime: string;
  tailleOctets: number;
  principale: boolean;
  ordreAffichage: number;
  dateAjout: string;
}

export interface SallePhotoSelection {
  files: File[];
  photos: { photoId: number | null; uploadIndex: number | null; principale: boolean }[];
}

export interface Salle {
  id: number;
  nom: string;
  capacite: number;
  type: TypeSalle;
  /** Libellé d'affichage du type, fourni par le serveur. */
  typeLibelle: string;
  equipements: Equipement[];
  actif: boolean;
  dateCreation: string;
  photos: SallePhoto[];
}

export interface CreateSalleRequest {
  nom: string;
  capacite: number;
  type: TypeSalle;
  /** Équipements existants à associer. */
  equipementIds: number[];
  /** Noms d'équipements à créer à la volée (réutilisés s'ils existent déjà, casse ignorée). */
  nouveauxEquipements: string[];
}

/** Corps de PUT /gerant/salles/{id} (US05) : mêmes champs que la création ; les équipements remplacent les anciens. */
export type UpdateSalleRequest = CreateSalleRequest;

/** Libellé d'un type de salle (pour les écrans qui n'ont pas de typeLibelle serveur). */
export function typeSalleLabel(type: TypeSalle): string {
  return TYPE_SALLE_OPTIONS.find((o) => o.value === type)?.label ?? type;
}
