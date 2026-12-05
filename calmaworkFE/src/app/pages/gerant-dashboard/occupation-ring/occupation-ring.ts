import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { Dashboard } from '../../../models/dashboard.models';

/** Taux d'occupation du jour : anneau (part occupée sur une piste neutre) + légende chiffrée. */
@Component({
  selector: 'app-occupation-ring',
  imports: [MatIconModule],
  templateUrl: './occupation-ring.html',
  styleUrl: './occupation-ring.scss',
})
export class OccupationRing {
  readonly occupation = input.required<Dashboard['occupation']>();

  protected readonly circumference = 2 * Math.PI * 52;
  protected readonly dash = computed(() => {
    const taux = this.occupation().taux ?? 0;
    return `${(taux / 100) * this.circumference} ${this.circumference}`;
  });
  protected readonly disponiblesPct = computed(() => {
    const t = this.occupation().taux;
    return t === null ? null : 100 - t;
  });
}
