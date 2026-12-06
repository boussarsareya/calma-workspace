import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { interval } from 'rxjs';

import { SeveriteAlerte, SuiviAlerte, TypeAlerte } from '../../models/suivi-rapport.models';
import { SuiviRapportService } from '../../services/suivi-rapport.service';

const ICONES: Record<TypeAlerte, string> = {
  RETARD: 'schedule',
  ABSENT: 'person_off',
  ARRIVEE_IMMINENTE: 'directions_walk',
  AUTORISATION_EN_ATTENTE: 'family_restroom',
  PAIEMENT_EN_ATTENTE: 'payments',
};

/** Alertes du jour de l'agent de suivi, actualisées toutes les 60 secondes. */
@Component({
  selector: 'app-suivi-alertes',
  imports: [RouterLink, MatIconModule],
  templateUrl: './suivi-alertes.html',
  styleUrl: './suivi-alertes.scss',
})
export class SuiviAlertes {
  private readonly service = inject(SuiviRapportService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly alertes = signal<SuiviAlerte[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly filtre = signal<SeveriteAlerte | ''>('');
  protected readonly majA = signal('');

  protected readonly visibles = computed(() => {
    const f = this.filtre();
    return (this.alertes() ?? []).filter((a) => !f || a.severite === f);
  });
  protected readonly compte = (s: SeveriteAlerte) => (this.alertes() ?? []).filter((a) => a.severite === s).length;
  protected readonly icone = (t: TypeAlerte) => ICONES[t];

  constructor() {
    this.charger();
    interval(60_000).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.charger());
  }

  protected charger(): void {
    this.error.set(null);
    this.service.alertes().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (data) => {
        this.alertes.set(data);
        this.majA.set(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
      },
      error: () => this.error.set('Impossible de charger les alertes.'),
    });
  }
}
