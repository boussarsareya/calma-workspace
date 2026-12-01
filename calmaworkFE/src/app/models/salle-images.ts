import { TypeSalle } from './salle.models';

export interface SalleImage {
  src: string;
  alt: string;
}

/**
 * Photo d'illustration par type de salle (les salles n'ont pas encore de photo propre).
 * Fichiers servis depuis src/image (voir angular.json, sortie « images/ »).
 */
export const SALLE_IMAGES: Record<TypeSalle, SalleImage> = {
  SALLE_INDIVIDUELLE: {
    src: 'images/IMG_2315.JPG',
    alt: 'Petite salle aux murs bleu marine, bureau en bois clair et fauteuils gris',
  },
  SALLE_REVISION: {
    src: 'images/IMG_2316.JPG',
    alt: 'Espace de travail lumineux avec bureaux en bois, chaises ergonomiques et plantes',
  },
  SALLE_REUNION: {
    src: 'images/IMG_2318.JPG',
    alt: 'Espace de travail en îlots avec écrans, plafond en bois et jardinières',
  },
  SALLE_FORMATION_GROUPE: {
    src: 'images/IMG_2317.JPG',
    alt: 'Salle de conférence avec grande table, écran mural et éclairage linéaire',
  },
};
