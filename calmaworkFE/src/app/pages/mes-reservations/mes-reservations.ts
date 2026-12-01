import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';

import {
  MesReservations,
  Reservation,
  STATUT_PAIEMENT_LABELS,
  STATUT_RESERVATION_LABELS,
} from '../../models/reservation.models';
import { ReservationService } from '../../services/reservation.service';
import { Alert } from '../../shared/alert/alert';

type Onglet = 'aVenir' | 'passees';

/** US12 : réservations de l'inscrit connecté, en deux onglets « À venir » et « Passées ». */
@Component({
  selector: 'app-mes-reservations',
  imports: [MatIconModule, MatProgressSpinnerModule, RouterLink, Alert],
  templateUrl: './mes-reservations.html',
  styleUrl: './mes-reservations.scss',
})
export class MesReservationsPage {
  private readonly reservationService = inject(ReservationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statutLabels = STATUT_RESERVATION_LABELS;
  protected readonly paiementLabels = STATUT_PAIEMENT_LABELS;

  protected readonly data = signal<MesReservations | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly onglet = signal<Onglet>('aVenir');

  protected readonly liste = computed<Reservation[]>(() => this.data()?.[this.onglet()] ?? []);
  protected readonly nbAVenir = computed(() => this.data()?.aVenir.length ?? 0);
  protected readonly nbPassees = computed(() => this.data()?.passees.length ?? 0);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.reservationService
      .mesReservations()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.data.set(data);
          this.loading.set(false);
        },
        error: () => {
          this.loadError.set(true);
          this.loading.set(false);
        },
      });
  }

  protected select(onglet: Onglet): void {
    this.onglet.set(onglet);
  }

  /** Flèches gauche / droite entre les onglets (motif ARIA « tabs »). */
  protected onTabKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();
    const next: Onglet = this.onglet() === 'aVenir' ? 'passees' : 'aVenir';
    this.onglet.set(next);
    (event.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(`#tab-${next}`)?.focus();
  }

  /** « 2030-03-15 » -> « Vendredi 15 mars 2030 » (date locale, sans décalage de fuseau). */
  protected formatDate(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number);
    const label = new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  /** « 2030-03-15 » -> « mars » (abrégé si long : « déc. »). */
  protected moisCourt(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { month: 'short' });
  }

  protected typeLabel(r: Reservation): string {
    return r.typeReservation === 'GROUPE' ? `Groupe · ${r.nombreParticipants} participants` : 'Individuelle';
  }
}
