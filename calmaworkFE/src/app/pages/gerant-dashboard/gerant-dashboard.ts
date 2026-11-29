import { NgOptimizedImage } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { ACTIVITE_ICONS, Dashboard, Periode, depuis } from '../../models/dashboard.models';
import { AuthService } from '../../services/auth.service';
import { DashboardService } from '../../services/dashboard.service';
import { Alert } from '../../shared/alert/alert';
import { ActivityChart } from './activity-chart/activity-chart';
import { OccupationRing } from './occupation-ring/occupation-ring';
import { StatCard } from './stat-card/stat-card';

interface QuickAction {
  label: string;
  icon: string;
  route: string;
  tone: 'navy' | 'orange';
}

/** Tableau de bord du gérant : toutes les valeurs viennent de GET /api/gerant/dashboard. */
@Component({
  selector: 'app-gerant-dashboard',
  imports: [NgOptimizedImage, MatIconModule, RouterLink, Alert, ActivityChart, OccupationRing, StatCard],
  templateUrl: './gerant-dashboard.html',
  styleUrl: './gerant-dashboard.scss',
})
export class GerantDashboard {
  private readonly dashboardService = inject(DashboardService);
  protected readonly user = inject(AuthService).currentUser;

  protected readonly periode = signal<Periode>('7J');
  /** null = premier chargement. */
  protected readonly data = signal<Dashboard | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly icons = ACTIVITE_ICONS;
  protected readonly depuis = depuis;

  protected readonly quickActions: readonly QuickAction[] = [
    { label: 'Ajouter un agent', icon: 'person_add', route: '/gerant/agents', tone: 'navy' },
    { label: 'Ajouter une salle', icon: 'add_business', route: '/gerant/salles', tone: 'orange' },
    { label: 'Voir les réservations', icon: 'event_note', route: '/gerant/reservations', tone: 'orange' },
    { label: 'Configurer les règles', icon: 'tune', route: '/gerant/regles', tone: 'navy' },
  ];

  /** Évolution « ce mois / mois précédent » des réservations. */
  protected readonly reservationTrend = computed(() => {
    const r = this.data()?.reservations;
    if (!r) {
      return { text: null, dir: 'flat' as const };
    }
    if (r.ceMois === 0 && r.moisPrecedent === 0) {
      return { text: null, dir: 'flat' as const };
    }
    const delta = r.ceMois - r.moisPrecedent;
    return {
      text: delta === 0 ? '=' : `${delta > 0 ? '+' : ''}${delta}`,
      dir: delta > 0 ? ('up' as const) : delta < 0 ? ('down' as const) : ('flat' as const),
    };
  });

  protected readonly spark = computed(() => this.data()?.evolution.points.map((p) => p.reservations) ?? []);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.dashboardService.get(this.periode()).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('Impossible de charger les statistiques. Vérifiez que le serveur est démarré, puis réessayez.');
      },
    });
  }

  protected changePeriode(periode: Periode): void {
    this.periode.set(periode);
    this.load();
  }
}
