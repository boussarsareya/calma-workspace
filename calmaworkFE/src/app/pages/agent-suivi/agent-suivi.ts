import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { PROFIL_LABELS, SallePlanning } from '../../models/planning.models';
import { PlanningService } from '../../services/planning.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { PageHero } from '../../shared/page-hero/page-hero';

/** US18 : planning du jour par salle — espace agent de suivi. */
@Component({
  selector: 'app-agent-suivi',
  imports: [MatIconModule, Alert, EmptyState, LoadingState, PageHero],
  templateUrl: './agent-suivi.html',
  styleUrl: './agent-suivi.scss',
})
export class AgentSuivi {
  private readonly planningService = inject(PlanningService);

  protected readonly today = new Date().toISOString().slice(0, 10);
  protected readonly date = signal(this.today);
  protected readonly filtreSalle = signal('');
  protected readonly planningData = signal<SallePlanning[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly PROFIL_LABELS = PROFIL_LABELS;

  protected readonly sallesFiltrees = computed(() => {
    const q = this.filtreSalle().toLowerCase().trim();
    return (this.planningData() ?? []).filter(
      (s) => !q || s.salleNom.toLowerCase().includes(q) || s.salleTypeLibelle.toLowerCase().includes(q),
    );
  });

  protected readonly totalCreneaux = computed(() =>
    (this.planningData() ?? []).reduce((n, s) => n + s.creneaux.length, 0),
  );

  protected readonly sallesOccupees = computed(() =>
    (this.planningData() ?? []).filter((s) => s.creneaux.length > 0).length,
  );

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.loadError.set(null);
    this.planningData.set(null);
    this.planningService.planningDuJour(this.date()).subscribe({
      next: (data) => this.planningData.set(data),
      error: () => this.loadError.set('Impossible de charger le planning.'),
    });
  }

  protected onDateChange(value: string): void {
    this.date.set(value);
    this.charger();
  }

  protected isToday(): boolean {
    return this.date() === this.today;
  }

  protected resetDate(): void {
    this.date.set(this.today);
    this.charger();
  }
}
