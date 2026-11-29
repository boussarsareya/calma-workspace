import { Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TYPE_SALLE_ICONS, equipementIcon } from '../../../models/equipement-icons';
import { Salle } from '../../../models/salle.models';
import { StatusBadge } from '../../../shared/status-badge/status-badge';

/**
 * Carte d'une salle (catalogue US07, résultats de recherche US08) : nom, type, capacité, équipements
 * et lien vers sa fiche. Le badge « Libre » n'est affiché que pour un résultat de recherche de disponibilités.
 */
@Component({
  selector: 'app-salle-card',
  imports: [MatIconModule, RouterLink, StatusBadge],
  templateUrl: './salle-card.html',
  styleUrl: './salle-card.scss',
})
export class SalleCard {
  readonly salle = input.required<Salle>();
  /** true : la salle est libre sur le créneau recherché (badge LIBRE). */
  readonly disponible = input(false);

  // Icônes partagées avec l'espace gérant (gerant-salles) : même rendu des types et équipements
  protected readonly typeIcons = TYPE_SALLE_ICONS;
  protected readonly icon = equipementIcon;
}
