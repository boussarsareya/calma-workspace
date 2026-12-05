import { Component, computed, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { DashboardPoint, PERIODE_OPTIONS, Periode } from '../../../models/dashboard.models';

/**
 * Évolution des réservations : courbe + aire (une seule série, nommée par le titre), filtre de période,
 * info-bulle au survol / au clavier, et vue tableau pour l'accessibilité.
 */
@Component({
  selector: 'app-activity-chart',
  imports: [MatIconModule],
  templateUrl: './activity-chart.html',
  styleUrl: './activity-chart.scss',
})
export class ActivityChart {
  readonly points = input.required<DashboardPoint[]>();
  readonly periode = input.required<Periode>();
  readonly loading = input(false);
  readonly periodeChange = output<Periode>();

  protected readonly options = PERIODE_OPTIONS;
  protected readonly active = signal<number | null>(null);
  protected readonly showTable = signal(false);

  /** Échelle « ronde » : au moins 4, puis multiple de 4 pour des graduations entières. */
  protected readonly max = computed(() => {
    const m = Math.max(0, ...this.points().map((p) => p.reservations));
    return Math.max(4, Math.ceil(m / 4) * 4);
  });
  protected readonly ticks = computed(() => [4, 3, 2, 1, 0].map((i) => (this.max() / 4) * i));
  protected readonly total = computed(() => this.points().reduce((s, p) => s + p.reservations, 0));

  /** Coordonnées en % (x : 0-100, y : 0-100 depuis le haut). */
  protected readonly coords = computed(() => {
    const pts = this.points();
    const n = Math.max(1, pts.length - 1);
    return pts.map((p, i) => ({ ...p, x: (i / n) * 100, y: 100 - (p.reservations / this.max()) * 100 }));
  });

  protected readonly paths = computed(() => {
    const c = this.coords();
    if (c.length === 0) {
      return { line: '', area: '' };
    }
    const line = c.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
    return { line, area: `${line} L100,100 L0,100 Z` };
  });

  /** Libellés d'abscisse : tous pour 7 points, sinon un sur trois environ. */
  protected readonly labelStep = computed(() => (this.points().length <= 8 ? 1 : Math.ceil(this.points().length / 7)));

  protected select(periode: Periode): void {
    if (periode !== this.periode()) {
      this.active.set(null);
      this.periodeChange.emit(periode);
    }
  }
}
