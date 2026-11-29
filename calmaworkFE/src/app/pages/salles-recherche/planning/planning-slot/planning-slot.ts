import { Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { Plage } from '../../../../models/planning.models';
import { Position } from '../planning-geometry';
import { ETATS, EtatCreneau } from '../planning-legend/planning-legend';

/**
 * Bloc positionné dans une colonne du calendrier. Un créneau libre est un vrai bouton (clavier, lecteur d'écran) ;
 * les autres blocs sont décoratifs (aria-hidden) : le résumé textuel de la colonne les décrit.
 */
@Component({
  selector: 'app-planning-slot',
  imports: [MatIconModule],
  templateUrl: './planning-slot.html',
  styleUrl: './planning-slot.scss',
  host: {
    '[style.top.px]': 'position().top',
    '[style.height.px]': 'position().height',
  },
})
export class PlanningSlot {
  readonly etat = input.required<EtatCreneau>();
  readonly plage = input.required<Plage>();
  readonly position = input.required<Position>();
  readonly salleNom = input('');
  /** Créneau libre déjà commencé ou passé : affiché mais non sélectionnable. */
  readonly passe = input(false);
  readonly selectionne = input(false);

  readonly choisir = output<void>();

  protected readonly info = computed(() => ETATS[this.etat()]);
  /** Libellé et heures seulement si le bloc est assez haut pour les afficher lisiblement. */
  protected readonly compact = computed(() => this.position().height < 44);
  protected readonly ariaLabel = computed(
    () =>
      `${this.salleNom()}, libre de ${this.plage().debut} à ${this.plage().fin}` +
      (this.passe() ? ', créneau passé' : ''),
  );
}
