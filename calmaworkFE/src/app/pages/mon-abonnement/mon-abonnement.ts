import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { StatutAbonnement, SubscriptionPlan, UserSubscription } from '../../models/subscription.models';
import { SubscriptionService } from '../../services/subscription.service';

@Component({
  selector: 'app-mon-abonnement',
  imports: [DatePipe, DecimalPipe, MatIconModule],
  templateUrl: './mon-abonnement.html',
  styleUrl: './mon-abonnement.scss',
})
export class MonAbonnement {
  private readonly service = inject(SubscriptionService);

  protected readonly plans = signal<SubscriptionPlan[]>([]);
  protected readonly subscriptions = signal<UserSubscription[]>([]);
  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly selectedPlan = signal<SubscriptionPlan | null>(null);
  protected readonly cancelConfirmationId = signal<number | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service.offres().subscribe({
      next: (plans) => {
        this.plans.set(plans);
        this.service.mesAbonnements().subscribe({
          next: (subscriptions) => {
            this.subscriptions.set(subscriptions);
            this.loading.set(false);
          },
          error: () => this.fail('Impossible de charger votre historique d’abonnement.'),
        });
      },
      error: () => this.fail('Impossible de charger les formules disponibles.'),
    });
  }

  protected requestSubscription(plan: SubscriptionPlan): void {
    this.selectedPlan.set(plan);
  }

  protected cancelSelection(): void {
    this.selectedPlan.set(null);
  }

  protected confirmSubscription(): void {
    const plan = this.selectedPlan();
    if (!plan || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    this.service.souscrire(plan.id).subscribe({
      next: () => {
        this.selectedPlan.set(null);
        this.busy.set(false);
        this.load();
      },
      error: () => {
        this.busy.set(false);
        this.error.set('La demande de souscription n’a pas abouti. Vérifiez votre abonnement puis réessayez.');
      },
    });
  }

  protected beginCancellation(subscriptionId: number): void {
    this.cancelConfirmationId.set(subscriptionId);
  }

  protected cancelCancellation(): void {
    this.cancelConfirmationId.set(null);
  }

  protected confirmCancellation(subscriptionId: number): void {
    this.busy.set(true);
    this.error.set(null);
    this.service.annuler(subscriptionId).subscribe({
      next: () => {
        this.cancelConfirmationId.set(null);
        this.busy.set(false);
        this.load();
      },
      error: () => {
        this.busy.set(false);
        this.error.set('Impossible d’annuler cet abonnement. Il a peut-être déjà été traité.');
      },
    });
  }

  protected renew(subscriptionId: number): void {
    this.busy.set(true);
    this.error.set(null);
    this.service.renouveler(subscriptionId).subscribe({
      next: () => {
        this.busy.set(false);
        this.load();
      },
      error: () => {
        this.busy.set(false);
        this.error.set('Le renouvellement manuel n’est pas encore disponible pour cet abonnement.');
      },
    });
  }

  protected downloadReceipt(paymentId: number): void {
    this.error.set(null);
    this.service.recuPdf(paymentId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `recu-abonnement-${paymentId}.pdf`;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.error.set('Le reçu est indisponible. Il sera téléchargeable après confirmation du paiement.'),
    });
  }

  protected statusLabel(status: StatutAbonnement): string {
    const labels: Record<StatutAbonnement, string> = {
      EN_ATTENTE_PAIEMENT: 'Paiement à effectuer',
      ACTIF: 'Actif',
      EN_ATTENTE_RENOUVELLEMENT: 'Renouvellement à régler',
      PAIEMENT_ECHOUE: 'Paiement échoué',
      SUSPENDU: 'Suspendu',
      ANNULE: 'Annulé',
      EXPIRE: 'Expiré',
    };
    return labels[status];
  }

  protected canCancel(subscription: UserSubscription): boolean {
    return ['EN_ATTENTE_PAIEMENT', 'ACTIF', 'EN_ATTENTE_RENOUVELLEMENT'].includes(subscription.status)
      && !subscription.cancelAtPeriodEnd;
  }

  protected canRenew(subscription: UserSubscription): boolean {
    return ['ACTIF', 'PAIEMENT_ECHOUE', 'EXPIRE', 'ANNULE'].includes(subscription.status);
  }

  private fail(message: string): void {
    this.error.set(message);
    this.loading.set(false);
  }
}
