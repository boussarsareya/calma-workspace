import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { ReservationImpayee } from '../../models/paiement.models';
import { NotificationService } from '../../services/notification.service';
import { PaiementService } from '../../services/paiement.service';
import {
  EncaisserDialog,
  EncaisserDialogData,
} from '../agent-paiement/encaisser-dialog/encaisser-dialog';

@Component({
  selector: 'app-paiement-impayees',
  imports: [MatIconModule, FormsModule, DecimalPipe],
  templateUrl: './paiement-impayees.html',
  styleUrl:    './paiement-impayees.scss',
})
export class PaiementImpayees {
  private readonly svc           = inject(PaiementService);
  private readonly dialog        = inject(MatDialog);
  private readonly notifications = inject(NotificationService);

  protected readonly loading    = signal(true);
  protected readonly error      = signal<string | null>(null);
  protected readonly all        = signal<ReservationImpayee[]>([]);
  protected readonly recherche  = signal('');
  protected readonly detailRow  = signal<ReservationImpayee | null>(null);

  protected readonly filtered = computed(() => {
    const q = this.recherche().toLowerCase();
    return this.all().filter(r =>
      !q ||
      r.salleNom.toLowerCase().includes(q)       ||
      r.inscritNom.toLowerCase().includes(q)     ||
      r.inscritPrenom.toLowerCase().includes(q)  ||
      r.inscritEmail.toLowerCase().includes(q),
    );
  });

  protected readonly totalMontant = computed(() =>
    this.filtered().reduce((s, r) => s + (r.montantTotal ?? 0), 0),
  );

  constructor() { this.load(); }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.detailRow.set(null);
    this.svc.impayees().subscribe({
      next: list => { this.all.set(list); this.loading.set(false); },
      error: ()  => { this.error.set('Impossible de charger les réservations impayées.'); this.loading.set(false); },
    });
  }

  protected openDetail(r: ReservationImpayee): void {
    this.detailRow.set(r);
  }

  protected closeDetail(): void {
    this.detailRow.set(null);
  }

  protected encaisser(r: ReservationImpayee): void {
    // EncaisserDialog attend un ReservationAEncaisser — les champs communs sont présents.
    const data: EncaisserDialogData = {
      reservation: {
        id:              r.id,
        salleNom:        r.salleNom,
        salleTypeLibelle: r.salleTypeLibelle,
        date:            r.date,
        heureDebut:      r.heureDebut,
        heureFin:        r.heureFin,
        inscritNom:      `${r.inscritPrenom} ${r.inscritNom}`,
        inscritEmail:    r.inscritEmail,
        montantTotal:    r.montantTotal,
        devise:          r.devise,
      },
    };
    this.dialog
      .open(EncaisserDialog, { data, width: '480px', maxWidth: '95vw', panelClass: 'drawer-panel' })
      .afterClosed()
      .subscribe(recu => {
        if (recu) {
          this.notifications.success(`Paiement enregistré — réf. ${recu.referenceRecu}`);
          this.all.update(list => list.filter(x => x.id !== recu.reservationId));
          if (this.detailRow()?.id === recu.reservationId) {
            this.detailRow.set(null);
          }
        }
      });
  }

  protected formatDate(d: string): string {
    return new Date(d).toLocaleDateString('fr-FR', {
      weekday: 'short', day: '2-digit', month: 'long', year: 'numeric',
    });
  }

  protected formatHeure(h: string): string {
    return h.substring(0, 5);
  }

  protected profilLabel(p: string | null): string {
    const map: Record<string, string> = {
      ETUDIANT:   'Étudiant',
      PROFESSIONNEL: 'Professionnel',
      ENTREPRISE: 'Entreprise',
    };
    return p ? (map[p] ?? p) : '—';
  }
}
