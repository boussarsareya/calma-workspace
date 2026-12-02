import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { ReservationSupervision } from '../../../models/reservation-supervision.models';
import { formatDateFr } from '../../../models/reservation.models';
import { formatMontant } from '../../../models/tarif.models';

export interface ReservationDetailsDialogData {
  reservation: ReservationSupervision;
}

@Component({
  selector: 'app-reservation-details-dialog',
  imports: [DatePipe, MatDialogModule, MatIconModule],
  templateUrl: './reservation-details-dialog.html',
  styleUrl: './reservation-details-dialog.scss',
})
export class ReservationDetailsDialog {
  private readonly dialogRef = inject<MatDialogRef<ReservationDetailsDialog>>(MatDialogRef);
  protected readonly reservation = inject<ReservationDetailsDialogData>(MAT_DIALOG_DATA).reservation;
  protected readonly formatDate = formatDateFr;
  protected readonly formatMontant = formatMontant;

  protected fermer(): void {
    this.dialogRef.close();
  }
}
