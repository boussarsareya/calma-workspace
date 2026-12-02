import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiError } from '../../../models/auth.models';
import {
  MODE_PAIEMENT_OPTIONS,
  ModePaiement,
  PaiementCreated,
  ReservationPaiement,
} from '../../../models/paiement.models';
import { formatDateFr } from '../../../models/reservation.models';
import { formatMontant } from '../../../models/tarif.models';
import { PaiementService } from '../../../services/paiement.service';
import { Alert } from '../../../shared/alert/alert';
import { RecuDialog, RecuDialogData } from '../recu-dialog/recu-dialog';

export interface EncaisserDialogData {
  reservation: ReservationPaiement;
}

/**
 * US16 : panneau latéral d'encaissement d'une réservation (espèces ou carte),
 * puis proposition immédiate de génération du reçu (US17).
 */
@Component({
  selector: 'app-encaisser-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './encaisser-dialog.html',
  styleUrl: './encaisser-dialog.scss',
})
export class EncaisserDialog {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly paiementService = inject(PaiementService);
  private readonly dialog = inject(MatDialog);
  private readonly dialogRef = inject<MatDialogRef<EncaisserDialog, PaiementCreated>>(MatDialogRef);
  protected readonly data = inject<EncaisserDialogData>(MAT_DIALOG_DATA);

  protected readonly reservation = this.data.reservation;
  protected readonly modes = MODE_PAIEMENT_OPTIONS;
  protected readonly formatDate = formatDateFr;
  protected readonly formatMontant = formatMontant;

  protected readonly form = this.fb.group({
    modePaiement: this.fb.control<ModePaiement>('ESPECES', Validators.required),
  });

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly confirmation = signal<PaiementCreated | null>(null);

  protected readonly clientNomComplet = computed(() => {
    const r = this.reservation;
    const nom = [r.clientPrenom, r.clientNom].filter(Boolean).join(' ').trim();
    return nom || r.clientEmail || 'Inscrit';
  });

  protected readonly montantLabel = computed(() => {
    const r = this.reservation;
    return r.montantTotal !== null ? formatMontant(r.montantTotal, r.devise) : 'Montant non défini';
  });

  protected onSubmit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid || this.submitting() || this.reservation.montantTotal === null) {
      return;
    }
    this.submitting.set(true);
    this.paiementService
      .enregistrer({
        reservationId: this.reservation.id,
        modePaiement: this.form.controls.modePaiement.value,
      })
      .subscribe({
        next: (created) => {
          this.submitting.set(false);
          this.confirmation.set(created);
        },
        error: (error: HttpErrorResponse) => {
          this.submitting.set(false);
          const body = error.error as Partial<ApiError> | null;
          if (error.status === 0) {
            this.errorMessage.set('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
          } else if (error.status !== 401 && error.status !== 403) {
            const detail = body?.fieldErrors?.[0]?.message ?? body?.message;
            this.errorMessage.set(detail ?? 'Impossible d\'enregistrer le paiement.');
          }
        },
      });
  }

  protected ouvrirRecu(): void {
    const paiementId = this.confirmation()?.paiement.id;
    if (!paiementId) {
      return;
    }
    this.dialog.open<RecuDialog, RecuDialogData>(RecuDialog, {
      data: { paiementId },
      panelClass: 'calma-receipt-dialog',
      width: 'min(820px, 96vw)',
      maxWidth: '96vw',
    });
  }

  protected close(): void {
    this.dialogRef.close(this.confirmation() ?? undefined);
  }
}
