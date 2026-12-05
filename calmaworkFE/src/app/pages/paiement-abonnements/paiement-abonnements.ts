import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { ModePaiementAbonnement, SubscriptionPayment } from '../../models/subscription.models';
import { SubscriptionService } from '../../services/subscription.service';

@Component({
  selector: 'app-paiement-abonnements',
  imports: [DatePipe, DecimalPipe, FormsModule, MatIconModule],
  templateUrl: './paiement-abonnements.html',
  styleUrl: './paiement-abonnements.scss',
})
export class PaiementAbonnements {
  private readonly service = inject(SubscriptionService);
  protected readonly payments = signal<SubscriptionPayment[]>([]);
  protected readonly loading = signal(true);
  protected readonly busyId = signal<number | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly success = signal<string | null>(null);
  protected method: ModePaiementAbonnement = 'ESPECES';

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.paiementsAConfirmer().subscribe({
      next: (payments) => {
        this.payments.set(payments);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les paiements d’abonnement en attente.');
        this.loading.set(false);
      },
    });
  }

  protected confirm(payment: SubscriptionPayment): void {
    this.busyId.set(payment.id);
    this.error.set(null);
    this.success.set(null);
    this.service.confirmerPaiement(payment.id, this.method).subscribe({
      next: () => {
        this.payments.update((items) => items.filter((item) => item.id !== payment.id));
        this.busyId.set(null);
        this.success.set(`Paiement de ${payment.inscritNom} confirmé. L’abonnement est maintenant actif.`);
      },
      error: () => {
        this.busyId.set(null);
        this.error.set(`Le paiement de ${payment.inscritNom} n’a pas pu être confirmé. Il a peut-être déjà été traité.`);
      },
    });
  }

  protected fail(payment: SubscriptionPayment): void {
    this.busyId.set(payment.id);
    this.error.set(null);
    this.success.set(null);
    this.service.marquerEchec(payment.id).subscribe({
      next: () => {
        this.payments.update((items) => items.filter((item) => item.id !== payment.id));
        this.busyId.set(null);
        this.success.set(`Paiement de ${payment.inscritNom} marqué en échec; aucun nouvel avantage n’a été activé.`);
      },
      error: () => {
        this.busyId.set(null);
        this.error.set(`Impossible d’enregistrer l’échec du paiement de ${payment.inscritNom}.`);
      },
    });
  }
}
