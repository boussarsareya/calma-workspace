import { Component, ElementRef, computed, effect, input, output, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';

import { formatDuree } from '../../../../models/regle-reservation.models';
import { SelectionCreneau } from '../../../../models/planning.models';
import { dateLongue, debutsPossibles, finsPossibles, minutesDe } from '../planning-geometry';

/**
 * Récapitulatif du créneau choisi : début et fin ajustables dans la plage libre et la durée maximale de la règle.
 * La réservation elle-même relève d'une US ultérieure : le bouton « Réserver » est désactivé.
 */
@Component({
  selector: 'app-slot-summary-panel',
  imports: [MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, RouterLink],
  templateUrl: './slot-summary-panel.html',
  styleUrl: './slot-summary-panel.scss',
})
export class SlotSummaryPanel {
  readonly selection = input.required<SelectionCreneau>();
  /** Minutes déjà écoulées si la date est aujourd'hui (débuts passés non proposés), null sinon. */
  readonly pasAvant = input<number | null>(null);

  readonly changer = output<SelectionCreneau>();
  readonly fermer = output<void>();

  private readonly titre = viewChild<ElementRef<HTMLElement>>('titre');

  protected readonly dateLongue = computed(() => dateLongue(this.selection().date));
  protected readonly debuts = computed(() => debutsPossibles(this.selection().plage, this.pasAvant()));
  protected readonly fins = computed(() => {
    const s = this.selection();
    return finsPossibles(s.debut, s.plage, s.salle.regle.dureeMaxMinutes);
  });
  protected readonly duree = computed(() => formatDuree(minutesDe(this.selection().fin) - minutesDe(this.selection().debut)));
  protected readonly dureeMax = computed(() => formatDuree(this.selection().salle.regle.dureeMaxMinutes));

  constructor() {
    // Accessibilité : le focus passe sur le récapitulatif à chaque nouveau créneau choisi
    effect(() => {
      this.selection();
      queueMicrotask(() => this.titre()?.nativeElement.focus());
    });
  }

  protected onDebut(event: Event): void {
    const debut = (event.target as HTMLSelectElement).value;
    const s = this.selection();
    const fins = finsPossibles(debut, s.plage, s.salle.regle.dureeMaxMinutes);
    // Conserve la durée choisie si possible, sinon la plus proche autorisée
    const duree = minutesDe(s.fin) - minutesDe(s.debut);
    const fin = fins.find((f) => minutesDe(f) - minutesDe(debut) === duree) ?? fins[fins.length - 1];
    this.changer.emit({ ...s, debut, fin });
  }

  protected onFin(event: Event): void {
    this.changer.emit({ ...this.selection(), fin: (event.target as HTMLSelectElement).value });
  }
}
