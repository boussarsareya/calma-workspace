import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin } from 'rxjs';

import { ApiError } from '../../models/auth.models';
import { ReservationSupervision } from '../../models/reservation-supervision.models';
import { Salle } from '../../models/salle.models';
import { STATUT_PAIEMENT_LABELS, formatDateFr } from '../../models/reservation.models';
import { formatMontant } from '../../models/tarif.models';
import { ReservationSupervisionService } from '../../services/reservation-supervision.service';
import { SalleService } from '../../services/salle.service';
import { Alert } from '../../shared/alert/alert';
import { PageHero } from '../../shared/page-hero/page-hero';
import { ReservationDetailsDialog, ReservationDetailsDialogData } from './reservation-details-dialog/reservation-details-dialog';

@Component({
  selector: 'app-gerant-reservations',
  imports: [MatIconModule, MatProgressSpinnerModule, Alert, PageHero],
  templateUrl: './gerant-reservations.html',
  styleUrl: './gerant-reservations.scss',
})
export class GerantReservations {
  private readonly reservationService = inject(ReservationSupervisionService);
  private readonly salleService = inject(SalleService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly paiementLabels = STATUT_PAIEMENT_LABELS;
  protected readonly formatDate = formatDateFr;
  protected readonly formatMontant = formatMontant;

  protected readonly reservations = signal<ReservationSupervision[] | null>(null);
  protected readonly salles = signal<Salle[]>([]);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly date = signal('');
  protected readonly salleId = signal('');
  protected readonly inscrit = signal('');
  protected readonly detailEnCours = signal<number | null>(null);
  protected readonly hasFilters = computed(() => !!this.date() || !!this.salleId() || !!this.inscrit().trim());

  constructor() {
    this.chargerInitialement();
  }

  protected appliquerFiltres(): void {
    this.loading.set(true);
    this.reservations.set(null);
    this.errorMessage.set(null);
    this.reservationService.rechercher({
      date: this.date() || undefined,
      salleId: this.salleId() ? Number(this.salleId()) : undefined,
      inscrit: this.inscrit().trim() || undefined,
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (reservations) => {
        this.reservations.set(reservations);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => this.onLoadError(error),
    });
  }

  protected reinitialiserFiltres(): void {
    this.date.set('');
    this.salleId.set('');
    this.inscrit.set('');
    this.appliquerFiltres();
  }

  protected voirDetails(reservationId: number): void {
    this.detailEnCours.set(reservationId);
    this.errorMessage.set(null);
    this.reservationService.obtenir(reservationId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (reservation) => {
        this.detailEnCours.set(null);
        this.dialog.open<ReservationDetailsDialog, ReservationDetailsDialogData>(ReservationDetailsDialog, {
          data: { reservation },
          panelClass: 'calma-details-dialog',
          width: 'min(760px, 96vw)',
          maxWidth: '96vw',
        });
      },
      error: (error: HttpErrorResponse) => {
        this.detailEnCours.set(null);
        const body = error.error as Partial<ApiError> | null;
        this.errorMessage.set(body?.message ?? 'Impossible de charger les détails de cette réservation.');
      },
    });
  }

  private chargerInitialement(): void {
    this.errorMessage.set(null);
    forkJoin({
      reservations: this.reservationService.rechercher(),
      salles: this.salleService.listSalles(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ reservations, salles }) => {
        this.reservations.set(reservations);
        this.salles.set(salles);
        this.loading.set(false);
      },
      error: (error: HttpErrorResponse) => this.onLoadError(error),
    });
  }

  private onLoadError(error: HttpErrorResponse): void {
    this.loading.set(false);
    this.reservations.set([]);
    const body = error.error as Partial<ApiError> | null;
    this.errorMessage.set(error.status === 0
      ? 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.'
      : body?.message ?? 'Impossible de charger les réservations.');
  }
}
