import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { Reservation } from '../../models/reservation.models';
import { ReservationService } from '../../services/reservation.service';
import { Alert } from '../alert/alert';

export interface CancelReservationDialogData {
  reservation: Reservation;
}

/**
 * US1 — Confirmation d'annulation d'une réservation.
 * Se ferme avec la réservation annulée (état mis à jour) ou undefined si l'utilisateur renonce.
 */
@Component({
  selector: 'app-cancel-reservation-dialog',
  imports: [MatDialogModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './cancel-reservation-dialog.html',
  styleUrl: './cancel-reservation-dialog.scss',
})
export class CancelReservationDialog {
  private readonly reservationService = inject(ReservationService);
  private readonly dialogRef = inject<MatDialogRef<CancelReservationDialog, Reservation>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly data = inject<CancelReservationDialogData>(MAT_DIALOG_DATA);

  protected readonly reserving = signal(false);
  protected readonly errorMsg = signal<string | null>(null);

  get r(): Reservation {
    return this.data.reservation;
  }

  protected confirmer(): void {
    if (this.reserving()) return;
    this.reserving.set(true);
    this.errorMsg.set(null);
    this.reservationService
      .annuler(this.r.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.reserving.set(false);
          this.dialogRef.close(updated);
        },
        error: (err: HttpErrorResponse) => {
          this.reserving.set(false);
          this.errorMsg.set(this.messageErreur(err));
        },
      });
  }

  protected conserver(): void {
    this.dialogRef.close(undefined);
  }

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

  private messageErreur(err: HttpErrorResponse): string {
    if (err.status === 0) return 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.';
    const body = err.error as { message?: string } | null;
    return body?.message ?? 'Une erreur est survenue. Veuillez réessayer plus tard.';
  }
}
