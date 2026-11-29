import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { TYPE_SALLE_ICONS, equipementIcon } from '../../../../models/equipement-icons';
import { SallePlanning } from '../../../../models/planning.models';

/** Nombre de pastilles d'équipements affichées avant « +N » (l'en-tête reste compact et collant). */
const MAX_EQUIPEMENTS = 3;

/** En-tête d'une colonne du calendrier : visuel du type, nom, capacité, type et équipements de la salle. */
@Component({
  selector: 'app-planning-column-header',
  imports: [MatIconModule, RouterLink],
  templateUrl: './planning-column-header.html',
  styleUrl: './planning-column-header.scss',
})
export class PlanningColumnHeader {
  readonly salle = input.required<SallePlanning>();

  protected readonly typeIcons = TYPE_SALLE_ICONS;
  protected readonly icon = equipementIcon;
  protected readonly visibles = computed(() => this.salle().equipements.slice(0, MAX_EQUIPEMENTS));
  protected readonly autres = computed(() => this.salle().equipements.slice(MAX_EQUIPEMENTS));
  protected readonly autresLibelle = computed(() => this.autres().map((e) => e.nom).join(', '));
}
