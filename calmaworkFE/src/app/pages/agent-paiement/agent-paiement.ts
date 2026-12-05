import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';

import { PaiementHistorique, ReservationAEncaisser } from '../../models/paiement.models';
import { formatMontant } from '../../models/tarif.models';
import { NotificationService } from '../../services/notification.service';
import { PaiementService } from '../../services/paiement.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { PageHero } from '../../shared/page-hero/page-hero';
import {
  EncaisserDialog,
  EncaisserDialogData,
} from './encaisser-dialog/encaisser-dialog';
import { RecuDialog, RecuDialogData } from './recu-dialog/recu-dialog';

type Onglet = 'encaisser' | 'historique';

/** US16 + US17 : interface de l'agent de paiement — encaissement et historique. */
@Component({
  selector: 'app-agent-paiement',
  imports: [
    MatIconModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
    Alert,
    EmptyState,
    LoadingState,
    PageHero,
  ],
  templateUrl: './agent-paiement.html',
  styleUrl: './agent-paiement.scss',
})
export class AgentPaiement {
  private readonly paiementService = inject(PaiementService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);

  // ---- Onglet actif
  protected readonly onglet = signal<Onglet>('encaisser');

  // ---- Onglet "À encaisser"
  protected readonly reservations = signal<ReservationAEncaisser[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly recherche = signal('');

  protected readonly reservationsFiltrees = computed(() => {
    const q = this.recherche().toLowerCase();
    return (this.reservations() ?? []).filter(
      (r) =>
        !q ||
        r.salleNom.toLowerCase().includes(q) ||
        r.inscritNom.toLowerCase().includes(q) ||
        r.inscritEmail.toLowerCase().includes(q) ||
        r.date.includes(q),
    );
  });

  // ---- Onglet "Historique"
  protected readonly historiqueData = signal<PaiementHistorique[] | null>(null);
  protected readonly historiqueError = signal<string | null>(null);
  protected readonly rechercheHistorique = signal('');
  private historiqueCharge = false;

  protected readonly historiqueFiltree = computed(() => {
    const q = this.rechercheHistorique().toLowerCase();
    return (this.historiqueData() ?? []).filter(
      (p) =>
        !q ||
        p.referenceRecu.toLowerCase().includes(q) ||
        p.salleNom.toLowerCase().includes(q) ||
        p.inscritNom.toLowerCase().includes(q) ||
        p.inscritEmail.toLowerCase().includes(q),
    );
  });

  protected formatMontant = formatMontant;

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.loadError.set(null);
    this.reservations.set(null);
    this.paiementService.aEncaisser().subscribe({
      next: (list) => this.reservations.set(list),
      error: () => this.loadError.set('Impossible de charger les réservations.'),
    });
  }

  protected basculerOnglet(o: Onglet): void {
    this.onglet.set(o);
    if (o === 'historique' && !this.historiqueCharge) {
      this.chargerHistorique();
    }
  }

  protected chargerHistorique(): void {
    this.historiqueError.set(null);
    this.historiqueData.set(null);
    this.historiqueCharge = false;
    this.paiementService.historique().subscribe({
      next: (list) => {
        this.historiqueData.set(list);
        this.historiqueCharge = true;
      },
      error: () => this.historiqueError.set('Impossible de charger l\'historique.'),
    });
  }

  protected ouvrirEncaissement(reservation: ReservationAEncaisser): void {
    const data: EncaisserDialogData = { reservation };
    this.dialog
      .open(EncaisserDialog, {
        data,
        width: '480px',
        maxWidth: '95vw',
        panelClass: 'drawer-panel',
      })
      .afterClosed()
      .subscribe((recu) => {
        if (recu) {
          this.notifications.success(`Paiement enregistré — réf. ${recu.referenceRecu}`);
          this.reservations.update((list) => (list ?? []).filter((r) => r.id !== recu.reservationId));
          // Invalider le cache historique pour forcer le rechargement au prochain accès
          this.historiqueCharge = false;
        }
      });
  }

  protected ouvrirRecu(paiementId: number, referenceRecu: string): void {
    const data: RecuDialogData = { paiementId, referenceRecu };
    this.dialog.open(RecuDialog, {
      data,
      width: '520px',
      maxWidth: '95vw',
      panelClass: 'drawer-panel',
    });
  }
}
