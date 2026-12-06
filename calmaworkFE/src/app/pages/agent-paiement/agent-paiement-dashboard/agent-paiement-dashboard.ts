import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../../services/auth.service';
import { PaiementService } from '../../../services/paiement.service';
import { PaiementHistorique, ReservationAEncaisser } from '../../../models/paiement.models';
import { StatCard } from '../../gerant-dashboard/stat-card/stat-card';
import { Alert } from '../../../shared/alert/alert';

/** Tableau de bord de l'agent de paiement (page /accueil). */
@Component({
  selector: 'app-agent-paiement-dashboard',
  imports: [RouterLink, MatIconModule, StatCard, Alert],
  templateUrl: './agent-paiement-dashboard.html',
  styleUrl: './agent-paiement-dashboard.scss',
})
export class AgentPaiementDashboard {
  private readonly paiementService = inject(PaiementService);
  private readonly auth = inject(AuthService);

  protected readonly prenom = computed(() => {
    const u = this.auth.currentUser();
    return u?.prenom || u?.nom || 'Agent';
  });

  protected readonly today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  protected readonly aEncaisserData = signal<ReservationAEncaisser[] | null>(null);
  protected readonly historiqueData = signal<PaiementHistorique[] | null>(null);
  protected readonly loadError = signal<string | null>(null);

  protected readonly totalAEncaisser = computed(() => this.aEncaisserData()?.length ?? null);
  protected readonly derniersPaiements = computed(() => (this.historiqueData() ?? []).slice(0, 5));
  protected readonly totalPaiements = computed(() => this.historiqueData()?.length ?? null);

  protected readonly montantDuJour = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return (this.historiqueData() ?? [])
      .filter((p) => p.datePaiement.startsWith(today))
      .reduce((s, p) => s + p.montant, 0);
  });

  protected readonly paiementsDuJour = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return (this.historiqueData() ?? []).filter((p) => p.datePaiement.startsWith(today)).length;
  });

  constructor() {
    this.paiementService.aEncaisser().subscribe({
      next: (data) => this.aEncaisserData.set(data),
      error: () => this.loadError.set('Impossible de charger les réservations à encaisser.'),
    });
    this.paiementService.historique().subscribe({
      next: (data) => this.historiqueData.set(data),
      error: () => {},
    });
  }

  protected formatMontant(montant: number): string {
    return montant.toLocaleString('fr-TN', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' TND';
  }
}
