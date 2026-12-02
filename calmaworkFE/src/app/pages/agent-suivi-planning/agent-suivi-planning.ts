import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subscription } from 'rxjs';

import { ApiError } from '../../models/auth.models';
import { PlanningJour, SallePlanning } from '../../models/planning.models';
import { STATUT_PAIEMENT_LABELS, formatDateFr } from '../../models/reservation.models';
import { PlanningService } from '../../services/planning.service';
import { Alert } from '../../shared/alert/alert';
import { PageHero } from '../../shared/page-hero/page-hero';

/** Planning quotidien par salle pour l'accueil des inscrits (US18). */
@Component({
  selector: 'app-agent-suivi-planning',
  imports: [MatIconModule, MatProgressSpinnerModule, Alert, PageHero],
  templateUrl: './agent-suivi-planning.html',
  styleUrl: './agent-suivi-planning.scss',
})
export class AgentSuiviPlanning {
  private readonly planningService = inject(PlanningService);
  private readonly destroyRef = inject(DestroyRef);
  private request: Subscription | null = null;

  protected readonly paiementLabels = STATUT_PAIEMENT_LABELS;
  protected readonly formatDate = formatDateFr;
  protected readonly date = signal(dateLocale());
  protected readonly salleFiltre = signal('TOUTES');
  protected readonly planning = signal<PlanningJour | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly salles = computed(() => {
    const result = this.planning()?.salles ?? [];
    return this.salleFiltre() === 'TOUTES'
      ? result
      : result.filter((salle) => salle.salleId === Number(this.salleFiltre()));
  });
  protected readonly nombreCreneaux = computed(
    () => (this.planning()?.salles ?? []).reduce((total, salle) => total + salle.creneaux.length, 0),
  );

  constructor() {
    this.charger();
  }

  protected charger(date = this.date()): void {
    this.request?.unsubscribe();
    this.date.set(date);
    this.loading.set(true);
    this.errorMessage.set(null);
    this.planning.set(null);
    this.request = this.planningService.consulterJour(date)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (planning) => {
          this.planning.set(planning);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          const body = error.error as Partial<ApiError> | null;
          if (error.status === 0) {
            this.errorMessage.set('Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.');
          } else if (error.status !== 401 && error.status !== 403) {
            this.errorMessage.set(body?.message ?? 'Impossible de charger le planning.');
          }
        },
      });
  }

  protected changerDate(value: string): void {
    if (value) {
      this.charger(value);
    }
  }

  protected changerSalle(value: string): void {
    this.salleFiltre.set(value || 'TOUTES');
  }

  protected aujourdHui(): void {
    this.salleFiltre.set('TOUTES');
    this.charger(dateLocale());
  }

}

function dateLocale(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
