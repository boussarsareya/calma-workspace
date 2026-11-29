import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Subject, catchError, map, of, switchMap } from 'rxjs';

import { ApiError } from '../../models/auth.models';
import { Planning, PlanningCriteres, SelectionCreneau } from '../../models/planning.models';
import { TYPE_SALLE_OPTIONS, TypeSalle } from '../../models/salle.models';
import { NotificationService } from '../../services/notification.service';
import { PlanningService } from '../../services/planning.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { PageHero } from '../../shared/page-hero/page-hero';
import { StatCard } from '../gerant-dashboard/stat-card/stat-card';
import { PlanningCalendar } from './planning/planning-calendar/planning-calendar';
import { dateLongue, decalerDate, minutesPasseesSiAujourdhui } from './planning/planning-geometry';
import { PlanningLegend } from './planning/planning-legend/planning-legend';
import { SlotSummaryPanel } from './planning/slot-summary-panel/slot-summary-panel';

type FieldName = 'date' | 'nombrePersonnes';

/** Date locale du jour au format « AAAA-MM-JJ » (celui de <input type="date"> et de l'API). */
export function aujourdhui(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Date passée refusée (même règle que le serveur). */
const pasDansLePasse: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  control.value && control.value < aujourdhui() ? { passe: true } : null;

/**
 * Rechercher une salle (US08) : calendrier des disponibilités du jour, une colonne par salle, au design de
 * l'espace gérant. Les plages libres, réservations et temps de battement sont calculés par le serveur
 * (mêmes règles que la recherche de disponibilités) ; la page ne fait que les afficher et valider la sélection.
 */
@Component({
  selector: 'app-salles-recherche',
  imports: [
    ReactiveFormsModule,
    MatIconModule,
    Alert,
    EmptyState,
    LoadingState,
    PageHero,
    StatCard,
    PlanningCalendar,
    PlanningLegend,
    SlotSummaryPanel,
  ],
  templateUrl: './salles-recherche.html',
  styleUrl: './salles-recherche.scss',
  // Même rendu que l'espace gérant, toujours en palette claire
  host: { class: 'theme-light cw-page' },
})
export class SallesRecherche {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly planningService = inject(PlanningService);
  private readonly notifications = inject(NotificationService);

  protected readonly minDate = aujourdhui();
  protected readonly types = TYPE_SALLE_OPTIONS;

  protected readonly form = this.fb.group({
    date: [aujourdhui(), [Validators.required, pasDansLePasse]],
    nombrePersonnes: this.fb.control<number | null>(1, [
      Validators.required,
      Validators.min(1),
      Validators.max(9999),
      Validators.pattern(/^\d+$/), // entier uniquement
    ]),
  });

  protected readonly typeFiltre = signal<TypeSalle | ''>('');
  /** null = pas encore chargé. */
  protected readonly planning = signal<Planning | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly selection = signal<SelectionCreneau | null>(null);
  /** Heure courante, rafraîchie chaque minute : ligne « maintenant » et créneaux passés. */
  protected readonly maintenant = signal(new Date());
  protected readonly dateAffichee = signal(aujourdhui());

  protected readonly dateLongue = computed(() => dateLongue(this.dateAffichee()));
  protected readonly estAujourdhui = computed(() => this.dateAffichee() <= aujourdhui(this.maintenant()));
  protected readonly pasAvant = computed(() => minutesPasseesSiAujourdhui(this.dateAffichee(), this.maintenant()));
  protected readonly aucunLibre = computed(() => {
    const p = this.planning();
    return !!p && p.salles.length > 0 && p.salles.every((s) => s.creneauxLibres.length === 0);
  });

  /** Chiffres du jour, calculés sur les données réelles du planning (null pendant le chargement). */
  protected readonly stats = computed(() => {
    const p = this.planning();
    if (!p || this.loading()) {
      return null;
    }
    return {
      salles: p.salles.length,
      libres: p.salles.reduce((n, s) => n + s.creneauxLibres.length, 0),
      occupations: p.salles.reduce((n, s) => n + s.occupations.length, 0),
      capacite: p.salles.reduce((max, s) => Math.max(max, s.capacite), 0),
    };
  });

  /** switchMap : une nouvelle demande annule la précédente (navigation rapide entre les jours). */
  private readonly chargement$ = new Subject<PlanningCriteres>();

  constructor() {
    const destroyRef = inject(DestroyRef);
    this.chargement$
      .pipe(
        switchMap((criteres) =>
          this.planningService.getPlanning(criteres).pipe(
            map((planning) => ({ planning, error: null as HttpErrorResponse | null })),
            catchError((error: HttpErrorResponse) => of({ planning: null, error })),
          ),
        ),
        takeUntilDestroyed(destroyRef),
      )
      .subscribe(({ planning, error }) => {
        this.loading.set(false);
        if (planning) {
          this.planning.set(planning);
        } else if (error) {
          this.onError(error);
        }
      });

    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const timer = setInterval(() => this.maintenant.set(new Date()), 60_000);
      destroyRef.onDestroy(() => clearInterval(timer));
    }
    this.charger();
  }

  /** Charge le planning de la date, du nombre de personnes et du type saisis. */
  protected charger(): void {
    const { date, nombrePersonnes } = this.form.controls;
    if (date.invalid || nombrePersonnes.invalid) {
      date.markAsTouched();
      nombrePersonnes.markAsTouched();
      return;
    }
    this.dateAffichee.set(date.value);
    this.selection.set(null);
    this.error.set(null);
    this.loading.set(true);
    this.chargement$.next({ date: date.value, nombrePersonnes: Number(nombrePersonnes.value), type: this.typeFiltre() });
  }

  protected decalerJour(jours: number): void {
    const cible = decalerDate(this.dateAffichee(), jours);
    this.form.controls.date.setValue(cible < aujourdhui() ? aujourdhui() : cible);
    this.charger();
  }

  protected allerAujourdhui(): void {
    this.form.controls.date.setValue(aujourdhui());
    this.charger();
  }

  protected onTypeFiltre(event: Event): void {
    this.typeFiltre.set((event.target as HTMLSelectElement).value as TypeSalle | '');
    this.charger();
  }

  /** Message d'erreur du champ (serveur ou validation locale), affiché seulement après interaction. */
  protected fieldError(name: FieldName): string | null {
    const control = this.form.controls[name];
    if (!control.touched || control.valid) {
      return null;
    }
    const server = control.errors?.['server'];
    if (typeof server === 'string') {
      return server;
    }
    if (name === 'date') {
      return control.hasError('required') ? 'La date est obligatoire.' : 'La date ne peut pas être dans le passé.';
    }
    return 'Indiquez un nombre entier entre 1 et 9999.';
  }

  private onError(error: HttpErrorResponse): void {
    this.planning.set(null);
    if (error.status === 400) {
      const body = error.error as ApiError | null;
      for (const fe of body?.fieldErrors ?? []) {
        const control = this.form.get(fe.field);
        control?.setErrors({ ...control.errors, server: fe.message });
        control?.markAsTouched();
      }
      this.error.set(body?.fieldErrors?.[0]?.message ?? body?.message ?? 'Les critères sont invalides.');
    } else if (error.status !== 401 && error.status !== 403) {
      this.error.set('Impossible de charger le calendrier des disponibilités.');
      this.notifications.error('Le calendrier des disponibilités n’a pas pu être chargé.');
    }
  }
}
