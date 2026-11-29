import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TYPE_SALLE_ICONS, equipementIcon } from '../../../models/equipement-icons';
import { Salle } from '../../../models/salle.models';

/** Carte d'une salle du catalogue (US07) : nom, type, capacité, équipements et lien vers sa fiche. */
@Component({
  selector: 'app-salle-card',
  imports: [MatIconModule, RouterLink],
  templateUrl: './salle-card.html',
  styleUrl: './salle-card.scss',
})
export class SalleCard {
  readonly salle = input.required<Salle>();

  // Icônes partagées avec l'espace gérant (gerant-salles) : même rendu des types et équipements
  protected readonly typeIcons = TYPE_SALLE_ICONS;
  protected readonly icon = equipementIcon;
}
