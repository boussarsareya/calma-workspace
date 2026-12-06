import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ParentDemande, STATUT_AUTORISATION_LABELS } from '../../models/autorisation.models';
import { AutorisationService } from '../../services/autorisation.service';

type Vue = 'dashboard' | 'autorisations';

/**
 * Profil parental : réservations faites par les enfants et demandes d'autorisation à traiter.
 * /parent/dashboard = vue d'ensemble ; /parent/autorisations = demandes en attente d'abord.
 */
@Component({
  selector: 'app-parent-espace',
  imports: [RouterLink, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './parent-espace.html',
  styleUrl: './parent-espace.scss',
})
export class ParentEspace {
  private readonly service = inject(AutorisationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly vue: Vue = inject(ActivatedRoute).snapshot.data['vue'] ?? 'dashboard';
  protected readonly labels = STATUT_AUTORISATION_LABELS;

  protected readonly demandes = signal<ParentDemande[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  /** Demande en cours de traitement (désactive ses boutons). */
  protected readonly enCours = signal<number | null>(null);
  protected readonly actionError = signal<string | null>(null);

  protected readonly enAttente = computed(() => this.demandes().filter((d) => d.decisionPossible));
  protected readonly autres = computed(() => this.demandes().filter((d) => !d.decisionPossible));
  protected readonly enfants = computed(
    () => new Set(this.demandes().map((d) => d.enfantEmail)).size,
  );
  protected readonly confirmees = computed(
    () => this.demandes().filter((d) => d.statutReservation === 'CONFIRMEE').length,
  );
  /** Vue « autorisations » : seules les demandes à traiter, puis l'historique. */
  protected readonly liste = computed(() => (this.vue === 'autorisations' ? this.demandes() : this.autres()));

  constructor() {
    this.charger();
  }

  protected charger(): void {
    this.loading.set(true);
    this.error.set(null);
    this.service
      .reservationsDesEnfants()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.demandes.set(data);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Impossible de charger les réservations de vos enfants.');
          this.loading.set(false);
        },
      });
  }

  protected decider(demande: ParentDemande, decision: 'APPROUVEE' | 'REFUSEE'): void {
    this.enCours.set(demande.id);
    this.actionError.set(null);
    this.service
      .decisionParent(demande.id, { decision })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (maj) => {
          this.demandes.update((l) => l.map((d) => (d.id === maj.id ? maj : d)));
          this.enCours.set(null);
        },
        error: (e: HttpErrorResponse) => {
          this.actionError.set(
            (e.error as { message?: string } | null)?.message ?? 'La décision n\'a pas pu être enregistrée.',
          );
          this.enCours.set(null);
          this.charger();
        },
      });
  }

  protected dateFr(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
  }

  protected statut(d: ParentDemande) {
    if (d.statut === 'APPROUVEE' && (d.statutReservation === 'CONFIRMEE' || d.statutReservation === 'TERMINEE')) {
      return { label: 'Réservation confirmée', icon: 'event_available', color: 'success' };
    }
    return this.labels[d.statut];
  }
}
