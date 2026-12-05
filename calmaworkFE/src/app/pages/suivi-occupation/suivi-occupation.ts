import { Component, computed, inject, signal, OnDestroy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { interval, Subscription } from 'rxjs';

import { PlanningService } from '../../services/planning.service';
import { OCCUPATION_LABELS, SalleOccupation } from '../../models/planning.models';
import { Alert } from '../../shared/alert/alert';

@Component({
  selector: 'app-suivi-occupation',
  imports: [MatIconModule, Alert],
  templateUrl: './suivi-occupation.html',
  styleUrl: './suivi-occupation.scss',
})
export class SuiviOccupation implements OnDestroy {
  private readonly planningService = inject(PlanningService);

  protected readonly data = signal<SalleOccupation[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly lastRefresh = signal<string | null>(null);
  protected readonly filterStatut = signal<string>('');
  protected readonly OCCUPATION_LABELS = OCCUPATION_LABELS;

  private refreshSub?: Subscription;

  protected readonly filtered = computed(() => {
    const f = this.filterStatut();
    return (this.data() ?? []).filter((s) => !f || s.statut === f);
  });

  protected readonly total      = computed(() => this.data()?.length ?? 0);
  protected readonly occupees   = computed(() => this.data()?.filter((s) => s.statut === 'OCCUPEE').length ?? 0);
  protected readonly aVenir     = computed(() => this.data()?.filter((s) => s.statut === 'RESERVATION_A_VENIR').length ?? 0);
  protected readonly libres     = computed(() => this.data()?.filter((s) => s.statut === 'LIBRE').length ?? 0);
  protected readonly tauxOccupation = computed(() =>
    this.total() > 0 ? Math.round((this.occupees() / this.total()) * 100) : 0,
  );

  constructor() {
    this.load();
    this.refreshSub = interval(60_000).subscribe(() => this.load());
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  protected load(): void {
    this.planningService.occupationActuelle().subscribe({
      next: (d) => {
        this.data.set(d);
        this.lastRefresh.set(
          new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        );
      },
      error: () => this.error.set("Impossible de charger l'occupation des salles."),
    });
  }

  protected statutIcon(statut: string): string {
    switch (statut) {
      case 'OCCUPEE': return 'person';
      case 'RESERVATION_A_VENIR': return 'schedule';
      default: return 'check_circle';
    }
  }
}
