import { Component, computed, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { formatDuree } from '../../../models/regle-reservation.models';

export interface ActivitePoint {
  /** Libellé court (« janv. »). */
  label: string;
  /** Libellé complet pour l'info-bulle et le tableau (« janvier 2026 »). */
  labelLong: string;
  reservations: number;
  minutes: number;
  /** Mois en cours : seul point étiqueté directement. */
  courant: boolean;
}

/**
 * Activité de réservation de l'inscrit : une série (réservations par mois), colonnes fines arrondies côté valeur,
 * info-bulle au survol / au clavier, et vue tableau pour l'accessibilité.
 */
@Component({
  selector: 'app-reservations-chart',
  imports: [MatIconModule],
  templateUrl: './reservations-chart.html',
  styleUrl: './reservations-chart.scss',
})
export class ReservationsChart {
  readonly points = input.required<ActivitePoint[]>();

  protected readonly active = signal<number | null>(null);
  protected readonly showTable = signal(false);
  protected readonly formatDuree = formatDuree;

  /** Échelle entière : au moins 4, multiple de 2 au-delà. */
  protected readonly max = computed(() => {
    const m = Math.max(0, ...this.points().map((p) => p.reservations));
    return Math.max(4, Math.ceil(m / 2) * 2);
  });
  protected readonly ticks = computed(() => [1, 0.5, 0].map((f) => this.max() * f));
  protected readonly total = computed(() => this.points().reduce((s, p) => s + p.reservations, 0));

  protected hauteur(p: ActivitePoint): number {
    return (p.reservations / this.max()) * 100;
  }
}
