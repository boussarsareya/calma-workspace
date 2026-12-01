import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';

type Feature = 'reservations' | 'rapports' | 'parametres';

const FEATURES: Record<Feature, { title: string; icon: string; text: string; story: string }> = {
  reservations: {
    title: 'Réservations',
    icon: 'event_note',
    text: 'Vous pourrez consulter, filtrer et suivre toutes les réservations des salles, avec leur statut (en attente, confirmée, annulée).',
    story: 'Arrive avec la recherche de disponibilités (US08) et la validation des créneaux (US13).',
  },
  rapports: {
    title: 'Rapports',
    icon: 'insert_chart',
    text: 'Vous pourrez exporter les statistiques d\'occupation et de fréquentation par salle et par période.',
    story: 'Prévu une fois les réservations en place, pour s\'appuyer sur des données réelles.',
  },
  parametres: {
    title: 'Paramètres',
    icon: 'settings',
    text: 'Vous pourrez gérer les informations de l\'espace (coordonnées, horaires généraux) et votre compte gérant.',
    story: 'Les horaires et durées par type de salle sont déjà réglables dans « Règles de réservation ».',
  },
};

/** Page d'attente pour les entrées du menu gérant dont la fonctionnalité n'est pas encore développée. */
@Component({
  selector: 'app-gerant-a-venir',
  imports: [MatIconModule, RouterLink],
  template: `
    <section class="soon" aria-labelledby="soon-title">
      <span class="soon__icon" aria-hidden="true"><mat-icon>{{ info().icon }}</mat-icon></span>
      <p class="soon__badge">Bientôt disponible</p>
      <h1 id="soon-title">{{ info().title }}</h1>
      <p class="soon__text">{{ info().text }}</p>
      <p class="soon__story"><mat-icon aria-hidden="true">info</mat-icon>{{ info().story }}</p>
      <a class="soon__back" routerLink="/gerant/dashboard"><mat-icon aria-hidden="true">arrow_back</mat-icon> Retour au dashboard</a>
    </section>
  `,
  styles: `
    .soon {
      max-width: 40rem;
      margin: var(--space-6) auto;
      padding: var(--space-5) var(--space-4);
      border: 1px solid var(--c-border);
      border-radius: 24px;
      background: #fff;
      box-shadow: var(--shadow-sm);
      text-align: center;
    }
    .soon__icon {
      display: inline-grid;
      place-items: center;
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: var(--c-primary-container);
      color: var(--c-brand-navy);
    }
    .soon__icon mat-icon { width: 34px; height: 34px; font-size: 34px; }
    .soon__badge {
      display: inline-block;
      margin: var(--space-2) 0 var(--space-1);
      padding: 0.2rem 0.8rem;
      border-radius: var(--radius-pill);
      background: var(--c-accent-container);
      color: var(--c-on-accent-container);
      font-size: var(--fs-xs);
      font-weight: var(--fw-bold);
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    h1 { color: var(--c-brand-navy); }
    .soon__text { color: var(--c-text-muted); }
    .soon__story {
      display: flex;
      gap: 0.5rem;
      align-items: flex-start;
      padding: var(--space-2);
      border-radius: 14px;
      background: var(--c-brand-linen);
      color: var(--c-brand-navy);
      font-size: var(--fs-sm);
      text-align: left;
    }
    .soon__back {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      margin-top: var(--space-2);
      padding: 0.7rem 1.2rem;
      border-radius: var(--radius-pill);
      background: var(--c-brand-navy);
      color: #fff;
      font-weight: var(--fw-semibold);
      text-decoration: none;
    }
    .soon__back:hover { background: var(--c-primary-hover); }
  `,
})
export class GerantAVenir {
  private readonly feature = toSignal(
    inject(ActivatedRoute).data.pipe(map((d) => (d['feature'] as Feature | undefined) ?? 'reservations')),
    { initialValue: 'reservations' as Feature },
  );
  protected readonly info = computed(() => FEATURES[this.feature()]);
}
