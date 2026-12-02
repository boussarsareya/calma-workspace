import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { jsPDF } from 'jspdf';

import { ApiError } from '../../../models/auth.models';
import { RecuPaiement } from '../../../models/paiement.models';
import { formatDateFr } from '../../../models/reservation.models';
import { formatMontant } from '../../../models/tarif.models';
import { PaiementService } from '../../../services/paiement.service';
import { Alert } from '../../../shared/alert/alert';

export interface RecuDialogData {
  paiementId: number;
}

/** Aperçu, téléchargement PDF et impression d'un reçu de paiement (US17). */
@Component({
  selector: 'app-recu-dialog',
  imports: [MatDialogModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './recu-dialog.html',
  styleUrl: './recu-dialog.scss',
})
export class RecuDialog {
  private readonly paiementService = inject(PaiementService);
  private readonly dialogRef = inject<MatDialogRef<RecuDialog>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly paiementId = inject<RecuDialogData>(MAT_DIALOG_DATA).paiementId;

  protected readonly recu = signal<RecuPaiement | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly formatMontant = formatMontant;
  protected readonly formatDate = formatDateFr;

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.paiementService.obtenirRecu(this.paiementId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (recu) => {
          this.recu.set(recu);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          if (error.status === 0) {
            this.errorMessage.set('Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.');
          } else if (error.status === 400 || error.status === 404) {
            const body = error.error as Partial<ApiError> | null;
            this.errorMessage.set(body?.message ?? 'Ce reçu est indisponible.');
          } else if (error.status !== 401 && error.status !== 403) {
            this.errorMessage.set('Une erreur est survenue. Veuillez réessayer plus tard.');
          }
        },
      });
  }

  protected telechargerPdf(): void {
    const recu = this.recu();
    if (!recu || !this.isBrowser) {
      return;
    }

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    pdf.setProperties({
      title: `Reçu ${recu.referenceRecu} · ${recu.centreNom}`,
      subject: 'Reçu de paiement',
      author: recu.centreNom,
    });

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(22);
    pdf.text(recu.centreNom, 105, 28, { align: 'center' });
    pdf.setFontSize(15);
    pdf.text('REÇU DE PAIEMENT', 105, 42, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(`N° ${recu.referenceRecu}`, 105, 50, { align: 'center' });
    pdf.text(`Émis le ${formatDateHeure(recu.datePaiement)}`, 105, 56, { align: 'center' });
    pdf.setDrawColor(220, 214, 204);
    pdf.line(20, 64, 190, 64);

    let y = 76;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('INSCRIT', 20, y);
    y += 8;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(recu.client ? `${recu.client.prenom} ${recu.client.nom}` : 'Informations indisponibles', 20, y);
    y += 6;
    if (recu.client) {
      pdf.text(`Email : ${recu.client.email}`, 20, y);
      y += 6;
      pdf.text(`Profil : ${recu.client.profilLibelle ?? 'Non renseigné'}`, 20, y);
      y += 10;
    }

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('RÉSERVATION', 20, y);
    y += 8;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(`Salle : ${recu.reservation.salleNom}`, 20, y);
    y += 6;
    pdf.text(`Date : ${this.formatDate(recu.reservation.date)}`, 20, y);
    y += 6;
    pdf.text(`Horaire : ${recu.reservation.heureDebut} – ${recu.reservation.heureFin}`, 20, y);
    y += 6;
    pdf.text(
      `Type : ${recu.reservation.typeReservationLibelle} · ${recu.reservation.nombreParticipants} participant${recu.reservation.nombreParticipants > 1 ? 's' : ''}`,
      20,
      y,
    );
    y += 12;

    pdf.setDrawColor(220, 214, 204);
    pdf.line(20, y, 190, y);
    y += 12;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('PAIEMENT', 20, y);
    y += 9;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(`Mode : ${recu.modePaiementLibelle}`, 20, y);
    y += 6;
    pdf.text(`Agent encaisseur : ${recu.agentNomComplet}`, 20, y);
    y += 12;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(17);
    pdf.text(`Montant payé : ${formatMontant(recu.montant, recu.devise)}`, 20, y);
    y += 14;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text('Merci pour votre confiance.', 105, y, { align: 'center' });

    const filenameReference = recu.referenceRecu.replace(/[^a-zA-Z0-9-]/g, '-');
    pdf.save(`recu-${filenameReference}.pdf`);
  }

  protected imprimer(): void {
    if (this.recu() && this.isBrowser) {
      this.document.defaultView?.print();
    }
  }

  protected fermer(): void {
    this.dialogRef.close();
  }
}

function formatDateHeure(value: string): string {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value));
}
