import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiError } from '../../../models/auth.models';
import {
  MODE_PAIEMENT_LABELS,
  ModePaiement,
  PaiementResponse,
  ReservationAEncaisser,
} from '../../../models/paiement.models';
import { formatMontant } from '../../../models/tarif.models';
import { PaiementService } from '../../../services/paiement.service';
import { Alert } from '../../../shared/alert/alert';
import { RecuDialog, RecuDialogData } from '../recu-dialog/recu-dialog';

export interface EncaisserDialogData {
  reservation: ReservationAEncaisser;
}

@Component({
  selector: 'app-encaisser-dialog',
  imports: [MatDialogModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './encaisser-dialog.html',
  styleUrl: './encaisser-dialog.scss',
})
export class EncaisserDialog {
  private readonly dialogRef = inject(MatDialogRef<EncaisserDialog, PaiementResponse | undefined>);
  private readonly data: EncaisserDialogData = inject(MAT_DIALOG_DATA);
  private readonly paiementService = inject(PaiementService);
  private readonly dialog = inject(MatDialog);

  protected readonly reservation = this.data.reservation;
  protected readonly modes: { value: ModePaiement; label: string; icon: string }[] = [
    { value: 'ESPECES', label: MODE_PAIEMENT_LABELS['ESPECES'], icon: 'payments' },
    { value: 'CARTE',   label: MODE_PAIEMENT_LABELS['CARTE'],   icon: 'credit_card' },
  ];

  protected mode           = signal<ModePaiement>('ESPECES');
  protected saving         = signal(false);
  protected errorMessage   = signal<string | null>(null);
  protected recu           = signal<PaiementResponse | null>(null);
  protected formatMontant  = formatMontant;

  protected choisirMode(m: ModePaiement): void {
    this.mode.set(m);
  }

  protected confirmer(): void {
    this.saving.set(true);
    this.errorMessage.set(null);
    this.paiementService
      .enregistrer({ reservationId: this.reservation.id, modePaiement: this.mode() })
      .subscribe({
        next: r  => { this.saving.set(false); this.recu.set(r); },
        error: (err: HttpErrorResponse) => {
          this.saving.set(false);
          const api = err.error as ApiError;
          this.errorMessage.set(api?.fieldErrors?.[0]?.message ?? api?.message ?? 'Une erreur est survenue.');
        },
      });
  }

  protected voirRecu(): void {
    const r = this.recu();
    if (!r) return;
    this.dialog.open(RecuDialog, {
      data: { paiementId: r.id, referenceRecu: r.referenceRecu } as RecuDialogData,
      width: '520px', maxWidth: '95vw', panelClass: 'drawer-panel',
    });
  }

  protected fermer(): void {
    this.dialogRef.close(this.recu() ?? undefined);
  }
}
