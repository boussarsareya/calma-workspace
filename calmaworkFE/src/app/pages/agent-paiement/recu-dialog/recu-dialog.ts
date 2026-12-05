import { Component, inject, signal } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { RecuData } from '../../../models/paiement.models';
import { formatMontant } from '../../../models/tarif.models';
import { PaiementService } from '../../../services/paiement.service';
import { Alert } from '../../../shared/alert/alert';

export interface RecuDialogData {
  paiementId: number;
  referenceRecu: string;
}

/**
 * US17 : dialogue affichant le reçu de paiement avec boutons Imprimer / Télécharger PDF.
 */
@Component({
  selector: 'app-recu-dialog',
  imports: [MatDialogModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './recu-dialog.html',
  styleUrl: './recu-dialog.scss',
})
export class RecuDialog {
  private readonly dialogRef = inject(MatDialogRef<RecuDialog>);
  protected readonly data: RecuDialogData = inject(MAT_DIALOG_DATA);
  private readonly paiementService = inject(PaiementService);

  protected readonly recu = signal<RecuData | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly downloading = signal(false);
  protected readonly formatMontant = formatMontant;

  constructor() {
    this.paiementService.recu(this.data.paiementId).subscribe({
      next: (r) => {
        this.recu.set(r);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Impossible de charger le reçu.');
        this.loading.set(false);
      },
    });
  }

  protected imprimer(): void {
    const r = this.recu();
    if (!r) return;
    const w = window.open('', '_blank', 'width=700,height=900');
    if (!w) return;
    w.document.write(this.buildRecuHtml(r));
    w.document.close();
    w.onload = () => {
      w.print();
      w.close();
    };
  }

  protected telechargerPdf(): void {
    this.downloading.set(true);
    this.paiementService.recuPdf(this.data.paiementId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.data.referenceRecu}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
        this.downloading.set(false);
      },
      error: () => this.downloading.set(false),
    });
  }

  protected fermer(): void {
    this.dialogRef.close();
  }

  private buildRecuHtml(r: RecuData): string {
    const mode = r.modePaiement === 'ESPECES'
      ? 'Espèces'
      : r.modePaiement === 'CARTE' ? 'Carte bancaire' : 'Paiement en ligne (historique)';
    const type =
      r.typeReservation === 'GROUPE'
        ? `Groupe (${r.nombreParticipants} pers.)`
        : 'Individuelle';
    const profil = r.inscritProfil ?? '—';
    return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Reçu ${r.referenceRecu}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 40px; color: #1e293b; font-size: 14px; }
    .header { text-align: center; margin-bottom: 24px; }
    .header h1 { margin: 0; font-size: 22px; color: #1a365d; letter-spacing: 0.05em; }
    .header .company { margin: 4px 0 0; color: #64748b; font-size: 13px; }
    .ref { text-align: center; color: #e65100; font-size: 15px; font-weight: bold; margin: 12px 0 20px; }
    hr { border: none; border-top: 1px solid #e2e8f0; margin: 20px 0; }
    .section-title { color: #1a365d; font-weight: bold; font-size: 13px; text-transform: uppercase;
                     letter-spacing: 0.05em; border-bottom: 2px solid #1a365d; padding-bottom: 4px;
                     margin: 20px 0 12px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
    td { padding: 6px 8px; vertical-align: top; }
    td:first-child { color: #64748b; width: 38%; }
    td:last-child { font-weight: 600; }
    .footer { text-align: center; color: #94a3b8; font-size: 12px; margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>REÇU DE PAIEMENT</h1>
    <p class="company">Calma WorkSpace</p>
  </div>
  <p class="ref">Référence : ${r.referenceRecu}</p>
  <hr>

  <div class="section-title">Paiement</div>
  <table>
    <tr><td>Date</td><td>${r.datePaiement}</td></tr>
    <tr><td>Mode de règlement</td><td>${mode}</td></tr>
    <tr><td>Montant</td><td>${r.montant} ${r.devise}</td></tr>
    <tr><td>Agent</td><td>${r.agentNom}</td></tr>
  </table>

  <div class="section-title">Réservation</div>
  <table>
    <tr><td>Salle</td><td>${r.salleNom} – ${r.salleTypeLibelle}</td></tr>
    <tr><td>Date</td><td>${r.date}</td></tr>
    <tr><td>Horaire</td><td>${r.heureDebut} – ${r.heureFin}</td></tr>
    <tr><td>Type</td><td>${type}</td></tr>
  </table>

  <div class="section-title">Inscrit</div>
  <table>
    <tr><td>Nom</td><td>${r.inscritNom}</td></tr>
    <tr><td>Email</td><td>${r.inscritEmail}</td></tr>
    <tr><td>Profil</td><td>${profil}</td></tr>
  </table>

  <div class="footer">Ce document fait foi de paiement · Calma WorkSpace</div>
</body>
</html>`;
  }
}
