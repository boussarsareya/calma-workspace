import { isPlatformBrowser } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Subject, catchError, map, of, switchMap } from 'rxjs';

import { ApiError } from '../../models/auth.models';
import { Planning, PlanningCriteres, SelectionCreneau } from '../../models/planning.models';
import { toMinutes } from '../../models/regle-reservation.models';
import { RechercheDisponibilite } from '../../models/salle-consultation.models';
import { Salle, TYPE_SALLE_OPTIONS, TypeSalle } from '../../models/salle.models';
import { NotificationService } from '../../services/notification.service';
import { PlanningService } from '../../services/planning.service';
import { SalleConsultationService } from '../../services/salle-consultation.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { SalleCard } from '../salles/salle-card/salle-card';
import { PlanningCalendar } from './planning/planning-calendar/planning-calendar';
import { dateLongue, decalerDate, minutesPasseesSiAujourdhui } from './planning/planning-geometry';
import { PlanningLegend } from './planning/planning-legend/planning-legend';
import { SlotSummaryPanel } from './planning/slot-summary-panel/slot-summary-panel';

type FieldName = 'date' | 'heureDebut' | 'heureFin' | 'nombrePersonnes';
type VueRecherche = 'liste' | 'calendrier';

const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Date locale du jour au format « AAAA-MM-JJ » (celui de <input type="date"> et de l'API). */
export function aujourdhui(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Date passée refusée (même règle que le serveur). */
const pasDansLePasse: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  control.value && control.value < aujourdhui() ? { passe: true } : null;

/** Heure de début : pour la date du jour, le créneau ne doit pas avoir déjà commencé. */
const debutAVenir: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const date = control.parent?.get('date')?.value;
  const debut = toMinutes(control.value);
  if (date !== aujourdhui() || debut === null) {
    return null;
  }
  const now = new Date();
  return debut <= now.getHours() * 60 + now.getMinutes() ? { dejaCommence: true } : null;
};

/** Heure de fin strictement après l'heure de début. */
const finApresDebut: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const debut = toMinutes(control.parent?.get('heureDebut')?.value);
  const fin = toMinutes(control.value);
  return debut !== null && fin !== null && fin <= debut ? { finAvantDebut: true } : null;
};

/**
 * Recherche des salles disponibles (US08) selon la date, le créneau et le nombre de personnes.
 * Validations alignées sur le serveur ; les règles des salles (horaires, durée max, battement, réservations
 * existantes) sont appliquées par le serveur, qui exclut simplement les salles qui ne conviennent pas.
 * Deux vues partagent la date et le nombre de personnes : la liste (créneau précis) et le calendrier du jour.
 */
@Component({
  selector: 'app-salles-recherche',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    Alert,
    EmptyState,
    LoadingState,
    SalleCard,
    PlanningCalendar,
    PlanningLegend,
    SlotSummaryPanel,
  ],
  templateUrl: './salles-recherche.html',
  styleUrl: './salles-recherche.scss',
})
export class SallesRecherche {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly consultation = inject(SalleConsultationService);

  protected readonly minDate = aujourdhui();

  protected readonly form = this.fb.group({
    date: [aujourdhui(), [Validators.required, pasDansLePasse]],
    heureDebut: ['', [Validators.required, Validators.pattern(HEURE), debutAVenir]],
    heureFin: ['', [Validators.required, Validators.pattern(HEURE), finApresDebut]],
    nombrePersonnes: this.fb.control<number | null>(1, [
      Validators.required,
      Validators.min(1),
      Validators.max(9999),
      Validators.pattern(/^\d+$/), // entier uniquement
    ]),
  });

  /** null = aucune recherche lancée. */
  protected readonly resultats = signal<Salle[] | null>(null);
  /** Critères de la dernière recherche réussie, rappelés au-dessus des résultats. */
  protected readonly criteres = signal<RechercheDisponibilite | null>(null);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly resume = computed(() => {
    const c = this.criteres();
    if (!c) {
      return '';
    }
    const [annee, mois, jour] = c.date.split('-');
    const personnes = c.nombrePersonnes > 1 ? `${c.nombrePersonnes} personnes` : '1 personne';
    return `le ${jour}/${mois}/${annee} de ${c.heureDebut} à ${c.heureFin} pour ${personnes}`;
  });

  protected readonly annonce = computed(() => {
    if (this.loading()) {
      return 'Recherche en cours…';
    }
    const salles = this.resultats();
    if (salles === null) {
      return '';
    }
    if (salles.length === 0) {
      return 'Aucune salle disponible sur ce créneau.';
    }
    return `${salles.length} ${salles.length > 1 ? 'salles disponibles' : 'salle disponible'} ${this.resume()}.`;
  });

  // --- Vue Calendrier (même date et même nombre de personnes que la liste) ---
  protected readonly types = TYPE_SALLE_OPTIONS;
  protected readonly vue = signal<VueRecherche>('liste');
  protected readonly typeFiltre = signal<TypeSalle | ''>('');
  /** null = pas encore chargé. */
  protected readonly planning = signal<Planning | null>(null);
  protected readonly planningLoading = signal(false);
  protected readonly planningError = signal<string | null>(null);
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

  private readonly planningService = inject(PlanningService);
  private readonly notifications = inject(NotificationService);
  /** switchMap : une nouvelle demande annule la précédente (navigation rapide entre les jours). */
  private readonly chargement$ = new Subject<PlanningCriteres>();

  constructor() {
    // Validations croisées : revalider le champ dépendant quand l'autre change
    const destroyRef = inject(DestroyRef);
    const { date, heureDebut, heureFin } = this.form.controls;
    date.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => heureDebut.updateValueAndValidity());
    heureDebut.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => heureFin.updateValueAndValidity());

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
        this.planningLoading.set(false);
        if (planning) {
          this.planning.set(planning);
        } else if (error) {
          this.onPlanningError(error);
        }
      });

    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const timer = setInterval(() => this.maintenant.set(new Date()), 60_000);
      destroyRef.onDestroy(() => clearInterval(timer));
    }
  }

  protected setVue(vue: VueRecherche): void {
    this.vue.set(vue);
    if (vue === 'calendrier') {
      this.chargerPlanning();
    }
  }

  /** Charge le planning de la date et du nombre de personnes saisis (validations identiques à la liste). */
  protected chargerPlanning(): void {
    const { date, nombrePersonnes } = this.form.controls;
    if (date.invalid || nombrePersonnes.invalid) {
      date.markAsTouched();
      nombrePersonnes.markAsTouched();
      return;
    }
    this.dateAffichee.set(date.value);
    this.selection.set(null);
    this.planningError.set(null);
    this.planningLoading.set(true);
    this.chargement$.next({ date: date.value, nombrePersonnes: Number(nombrePersonnes.value), type: this.typeFiltre() });
  }

  protected decalerJour(jours: number): void {
    const cible = decalerDate(this.dateAffichee(), jours);
    this.form.controls.date.setValue(cible < aujourdhui() ? aujourdhui() : cible);
    this.chargerPlanning();
  }

  protected allerAujourdhui(): void {
    this.form.controls.date.setValue(aujourdhui());
    this.chargerPlanning();
  }

  protected onTypeFiltre(event: Event): void {
    this.typeFiltre.set((event.target as HTMLSelectElement).value as TypeSalle | '');
    this.chargerPlanning();
  }

  private onPlanningError(error: HttpErrorResponse): void {
    this.planning.set(null);
    if (error.status === 400) {
      const body = error.error as ApiError | null;
      for (const fe of body?.fieldErrors ?? []) {
        const control = this.form.get(fe.field);
        control?.setErrors({ ...control.errors, server: fe.message });
        control?.markAsTouched();
      }
      this.planningError.set(body?.fieldErrors?.[0]?.message ?? body?.message ?? 'Les critères sont invalides.');
    } else if (error.status !== 401 && error.status !== 403) {
      this.planningError.set('Impossible de charger le calendrier des disponibilités.');
      this.notifications.error('Le calendrier des disponibilités n’a pas pu être chargé.');
    }
  }

  protected onSubmit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const criteres: RechercheDisponibilite = {
      date: value.date,
      heureDebut: value.heureDebut,
      heureFin: value.heureFin,
      nombrePersonnes: Number(value.nombrePersonnes),
    };
    this.loading.set(true);
    this.consultation.rechercherDisponibles(criteres).subscribe({
      next: (salles) => {
        this.loading.set(false);
        this.criteres.set(criteres);
        this.resultats.set(salles);
      },
      error: (error: HttpErrorResponse) => {
        this.loading.set(false);
        this.resultats.set(null);
        this.onError(error);
      },
    });
  }

  protected hasError(name: FieldName, error: string): boolean {
    return this.form.controls[name].hasError(error);
  }

  /** Message renvoyé par le serveur pour ce champ (400), le cas échéant. */
  protected serverError(name: FieldName): string | null {
    const value = this.form.controls[name].errors?.['server'];
    return typeof value === 'string' ? value : null;
  }

  private onError(error: HttpErrorResponse): void {
    if (error.status === 400) {
      const body = error.error as ApiError | null;
      const general: string[] = [];
      for (const fe of body?.fieldErrors ?? []) {
        const control = this.form.get(fe.field);
        if (control) {
          control.setErrors({ ...control.errors, server: fe.message });
          control.markAsTouched();
        } else {
          general.push(fe.message);
        }
      }
      this.errorMessage.set(
        general.length > 0 ? general.join(' ') : (body?.message ?? 'Les critères de recherche sont invalides.'),
      );
    } else if (error.status !== 401 && error.status !== 403) {
      // 401 et 403 sont déjà gérés par l'intercepteur (redirections)
      this.errorMessage.set('La recherche a échoué. Vérifiez votre connexion puis réessayez.');
    }
  }
}
