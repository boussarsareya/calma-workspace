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
