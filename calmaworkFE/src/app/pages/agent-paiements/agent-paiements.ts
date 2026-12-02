import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { forkJoin } from 'rxjs';

import { PaiementCreated, ReservationPaiement } from '../../models/paiement.models';
import { STATUT_PAIEMENT_LABELS, formatDateFr } from '../../models/reservation.models';
import { formatMontant } from '../../models/tarif.models';
import { NotificationService } from '../../services/notification.service';
import { PaiementService } from '../../services/paiement.service';
import { Alert } from '../../shared/alert/alert';
import { PageHero } from '../../shared/page-hero/page-hero';
import { EncaisserDialog, EncaisserDialogData } from './encaisser-dialog/encaisser-dialog';
import { RecuDialog, RecuDialogData } from './recu-dialog/recu-dialog';

type FiltrePaiement = 'A_ENCAISSER' | 'TOUTES';

/** Espace d'encaissement réservé aux agents de paiement (US16). */
@Component({
  selector: 'app-agent-paiements',
  imports: [MatIconModule, MatProgressSpinnerModule, Alert, PageHero],
  templateUrl: './agent-paiements.html',
  styleUrl: './agent-paiements.scss',
})
export class AgentPaiements {
  private readonly paiementService = inject(PaiementService);
  private readonly notifications = inject(NotificationService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly paiementLabels = STATUT_PAIEMENT_LABELS;
  protected readonly formatDate = formatDateFr;
  protected readonly formatMontant = formatMontant;

  protected readonly reservations = signal<ReservationPaiement[] | null>(null);
  protected readonly impayees = signal<ReservationPaiement[] | null>(null);
  protected readonly loadError = signal(false);
  protected readonly recherche = signal('');
  protected readonly filtre = signal<FiltrePaiement>('A_ENCAISSER');
  protected readonly detailsId = signal<number | null>(null);

  protected readonly enAttente = computed(() => this.impayees() ?? []);
  protected readonly encaissements = computed(
    () => (this.reservations() ?? []).filter((r) => r.statutPaiement === 'PAYE'),
  );
  protected readonly liste = computed(() => {
    const query = normalize(this.recherche());
    const source = this.filtre() === 'A_ENCAISSER' ? this.enAttente() : this.reservations() ?? [];
    return source
      .filter((r) => !query || normalize(searchableText(r)).includes(query))
      .sort((a, b) => a.date.localeCompare(b.date) || a.heureDebut.localeCompare(b.heureDebut));
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadError.set(false);
    this.reservations.set(null);
    this.impayees.set(null);
    forkJoin({
      reservations: this.paiementService.listerReservations(),
      impayees: this.paiementService.listerReservationsImpayees(),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ reservations, impayees }) => {
        this.reservations.set(reservations);
        this.impayees.set(impayees);
      },
      error: () => {
        this.reservations.set([]);
        this.impayees.set([]);
        this.loadError.set(true);
      },
    });
  }

  protected choisirFiltre(filtre: FiltrePaiement): void {
    this.filtre.set(filtre);
    this.detailsId.set(null);
  }

  protected basculerDetails(reservationId: number): void {
    this.detailsId.update((current) => current === reservationId ? null : reservationId);
  }

  protected ouvrirEncaissement(reservation: ReservationPaiement): void {
    if (reservation.statutPaiement !== 'EN_ATTENTE' || reservation.montantTotal === null) {
      return;
    }

    this.dialog
      .open<EncaisserDialog, EncaisserDialogData, PaiementCreated>(EncaisserDialog, {
          data: { reservation },
          panelClass: 'calma-drawer',
          position: { right: '0', top: '0' },
          height: '100dvh',
          width: 'min(100vw, 520px)',
          maxWidth: '100vw',
        })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((created) => {
        if (created) {
          this.notifications.success(`Paiement enregistré · reçu ${created.paiement.referenceRecu}.`);
          this.load();
        }
      });
  }

  protected ouvrirRecu(paiementId: number): void {
    this.dialog.open<RecuDialog, RecuDialogData>(RecuDialog, {
      data: { paiementId },
      panelClass: 'calma-receipt-dialog',
      width: 'min(820px, 96vw)',
      maxWidth: '96vw',
    });
  }
}

function searchableText(reservation: ReservationPaiement): string {
  return [
    reservation.clientPrenom,
    reservation.clientNom,
    reservation.clientEmail,
    reservation.salleNom,
    reservation.salleTypeLibelle,
    reservation.date,
    reservation.heureDebut,
    reservation.heureFin,
    reservation.paiement?.referenceRecu,
  ]
    .filter(Boolean)
    .join(' ');
}

function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
