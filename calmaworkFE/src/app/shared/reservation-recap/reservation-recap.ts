import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { formatDuree } from '../../models/regle-reservation.models';
import { ReservationPreview, formatDateFr } from '../../models/reservation.models';
import { formatMontant } from '../../models/tarif.models';

/**
 * US15 : récapitulatif complet d'une réservation et détail du calcul tarifaire
 * avant confirmation définitive.
 */
@Component({
  selector: 'app-reservation-recap',
  imports: [MatIconModule],
  templateUrl: './reservation-recap.html',
  styleUrl: './reservation-recap.scss',
})
export class ReservationRecap {
  readonly preview = input.required<ReservationPreview>();

  protected readonly dateFormatee = computed(() => formatDateFr(this.preview().date));
  protected readonly dureeFormatee = computed(() => formatDuree(this.preview().dureeMinutes));
  protected readonly typeLabel = computed(() =>
    this.preview().typeReservation === 'GROUPE' ? 'En groupe' : 'Individuelle',
  );
  protected readonly participantsLabel = computed(() => {
    const n = this.preview().nombreParticipants;
    return `${n} participant${n > 1 ? 's' : ''}`;
  });
  protected readonly montantTotalLabel = computed(() => {
    const p = this.preview();
    return p.montantTotal !== null ? formatMontant(p.montantTotal, p.devise) : null;
  });
  protected readonly coutHoraireLabel = computed(() => {
    const p = this.preview();
    return p.coutHoraire !== null ? formatMontant(p.coutHoraire, p.devise) : null;
  });
  protected readonly tarifHoraireLabel = computed(() => {
    const p = this.preview();
    return p.tarifHoraire !== null ? formatMontant(p.tarifHoraire, p.devise) : null;
  });
  protected readonly tarifJournalierLabel = computed(() => {
    const p = this.preview();
    return p.tarifJournalier !== null ? formatMontant(p.tarifJournalier, p.devise) : null;
  });
  protected readonly economieLabel = computed(() => {
    const p = this.preview();
    return p.economie !== null && p.economie > 0 ? formatMontant(p.economie, p.devise) : null;
  });
}
