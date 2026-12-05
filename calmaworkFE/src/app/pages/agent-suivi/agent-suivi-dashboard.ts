import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { AuthService } from '../../services/auth.service';
import { PlanningService } from '../../services/planning.service';
import { PROFIL_LABELS, SallePlanning, PlanningCreneau } from '../../models/planning.models';
import { StatCard } from '../gerant-dashboard/stat-card/stat-card';
import { Alert } from '../../shared/alert/alert';

interface CreneauFlat extends PlanningCreneau {
  salleNom: string;
}

/** Tableau de bord de l'agent de suivi (page /accueil). */
@Component({
  selector: 'app-agent-suivi-dashboard',
  imports: [RouterLink, MatIconModule, StatCard, Alert],
  templateUrl: './agent-suivi-dashboard.html',
  styleUrl: './agent-suivi-dashboard.scss',
})
export class AgentSuiviDashboard {
  private readonly planningService = inject(PlanningService);
  private readonly auth = inject(AuthService);

  protected readonly prenom = computed(() => {
    const u = this.auth.currentUser();
    return u?.prenom || u?.nom || 'Agent';
  });

  protected readonly today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  protected readonly todayIso = new Date().toISOString().slice(0, 10);

  protected readonly planningData = signal<SallePlanning[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly PROFIL_LABELS = PROFIL_LABELS;

  protected readonly totalSalles = computed(() => this.planningData()?.length ?? null);
  protected readonly sallesOccupees = computed(() =>
    this.planningData()?.filter((s) => s.creneaux.length > 0).length ?? null,
  );
  protected readonly totalCreneaux = computed(() =>
    this.planningData()?.reduce((n, s) => n + s.creneaux.length, 0) ?? null,
  );
  protected readonly aEncaisser = computed(() =>
    this.planningData()
      ?.flatMap((s) => s.creneaux)
      .filter((c) => c.statutPaiement === 'EN_ATTENTE').length ?? null,
  );

  /** Tous les créneaux d'aujourd'hui, triés chronologiquement, avec le nom de la salle. */
  protected readonly creneauxDuJour = computed<CreneauFlat[]>(() => {
    return (this.planningData() ?? [])
      .flatMap((s) => s.creneaux.map((c) => ({ ...c, salleNom: s.salleNom })))
      .sort((a, b) => a.heureDebut.localeCompare(b.heureDebut));
  });

  protected readonly prochains = computed(() => this.creneauxDuJour().slice(0, 6));

  constructor() {
    this.planningService.planningDuJour(this.todayIso).subscribe({
      next: (data) => this.planningData.set(data),
      error: () => this.loadError.set('Impossible de charger le planning du jour.'),
    });
  }

  protected isNow(heureDebut: string, heureFin: string): boolean {
    const now = new Date();
    const hh = now.getHours() * 60 + now.getMinutes();
    const [h1, m1] = heureDebut.split(':').map(Number);
    const [h2, m2] = heureFin.split(':').map(Number);
    return hh >= h1 * 60 + m1 && hh < h2 * 60 + m2;
  }

  protected isPast(heureFin: string): boolean {
    const now = new Date();
    const hh = now.getHours() * 60 + now.getMinutes();
    const [h, m] = heureFin.split(':').map(Number);
    return hh >= h * 60 + m;
  }
}
