import { TypeSalle } from './salle.models';

/** Icône Material d'un équipement, d'après son nom (casse et accents ignorés) ; icône générique sinon. */
export function equipementIcon(nom: string): string {
  const n = nom.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  if (n.includes('wi-fi') || n.includes('wifi')) return 'wifi';
  if (n.includes('visio')) return 'video_call';
  if (n.includes('projecteur')) return 'videocam';
  if (n.includes('ecran') || n.includes('tv')) return 'tv';
  if (n.includes('tableau')) return 'draw';
  if (n.includes('clim')) return 'ac_unit';
  if (n.includes('micro') || n.includes('son')) return 'mic';
  if (n.includes('imprim')) return 'print';
  if (n.includes('cafe') || n.includes('the')) return 'coffee';
  if (n.includes('prise')) return 'power';
  return 'check_circle';
}

/** Icône d'un type de salle. */
export const TYPE_SALLE_ICONS: Record<TypeSalle, string> = {
  SALLE_INDIVIDUELLE: 'person',
  SALLE_REVISION: 'menu_book',
  SALLE_REUNION: 'groups',
  SALLE_FORMATION_GROUPE: 'school',
};
