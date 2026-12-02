import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Subscription, interval } from 'rxjs';

import { ApiError } from '../../models/auth.models';
import { EtatOccupation, OccupationActuelle } from '../../models/occupation.models';
import { OccupationService } from '../../services/occupation.service';
import { Alert } from '../../shared/alert/alert';
import { PageHero } from '../../shared/page-hero/page-hero';

const ETAT_LABELS: Record<EtatOccupation, { label: string; icon: string }> = {
  OCCUPEE: { label: 'Occupée', icon: 'meeting_room' },
  RESERVATION_A_VENIR: { label: 'Réservation à venir', icon: 'schedule' },
  LIBRE: { label: 'Libre', icon: 'check_circle' },
};

/** Vue d'occupation en direct réservée à l'agent de suivi et au gérant (US19). */
@Component({
  selector: 'app-agent-suivi-occupation',
  imports: [MatIconModule, MatProgressSpinnerModule, Alert, PageHero],
  templateUrl: './agent-suivi-occupation.html',
  styleUrl: './agent-suivi-occupation.scss',
})
export class AgentSuiviOccupation {
  private readonly occupationService = inject(OccupationService);
  private readonly destroyRef = inject(DestroyRef);
  private request: Subscription | null = null;

  protected readonly etatLabels = ETAT_LABELS;
  protected readonly occupation = signal<OccupationActuelle | null>(null);
  protected readonly loading = signal(true);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly compteurs = computed(() => {
    const salles = this.occupation()?.salles ?? [];
    return {
      occupees: salles.filter((salle) => salle.etat === 'OCCUPEE').length,
      aVenir: salles.filter((salle) => salle.etat === 'RESERVATION_A_VENIR').length,
      libres: salles.filter((salle) => salle.etat === 'LIBRE').length,
    };
  });

  constructor() {
    this.charger();
    interval(60_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.charger(false));
  }

  protected charger(afficherChargement = true): void {
    this.request?.unsubscribe();
    if (afficherChargement) {
      this.loading.set(true);
      this.occupation.set(null);
    }
    this.errorMessage.set(null);
    this.request = this.occupationService.consulterOccupationActuelle()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (occupation) => {
          this.occupation.set(occupation);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          const body = error.error as Partial<ApiError> | null;
          if (error.status === 0) {
            this.errorMessage.set('Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.');
          } else if (error.status !== 401 && error.status !== 403) {
            this.errorMessage.set(body?.message ?? 'Impossible de charger l’état d’occupation des salles.');
          }
        },
      });
  }
}
