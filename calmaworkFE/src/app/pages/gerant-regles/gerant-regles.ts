import { HttpErrorResponse } from '@angular/common/http';
import { Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiError } from '../../models/auth.models';
import { RegleReservation, RegleReservationRequest, formatDuree, toMinutes } from '../../models/regle-reservation.models';
import { TYPE_SALLE_ICONS } from '../../models/equipement-icons';
import { TypeSalle } from '../../models/salle.models';
import { NotificationService } from '../../services/notification.service';
import { RegleReservationService } from '../../services/regle-reservation.service';
import { Alert } from '../../shared/alert/alert';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { PageHero } from '../../shared/page-hero/page-hero';

type FieldName = 'heureOuverture' | 'heureFermeture' | 'dureeMaxMinutes' | 'tempsBattementMinutes';

type RegleForm = FormGroup<{
  heureOuverture: FormControl<string>;
  heureFermeture: FormControl<string>;
  dureeMaxMinutes: FormControl<number | null>;
  tempsBattementMinutes: FormControl<number | null>;
}>;

/** Une carte par type de salle. */
interface CarteRegle {
  typeSalle: TypeSalle;
  libelle: string;
  form: RegleForm;
  parDefaut: WritableSignal<boolean>;
  /** Dernières valeurs enregistrées (ou par défaut) : alimentent la vue d'ensemble. */
  saved: WritableSignal<RegleReservation>;
  updatedAt: WritableSignal<string | null>;
  saving: WritableSignal<boolean>;
  error: WritableSignal<string | null>;
}

/**
 * Règles croisées, identiques à celles du serveur : ouverture strictement avant fermeture,
 * durée maximale au plus égale à l'amplitude d'ouverture.
 */
export const regleReservationValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const ouverture = toMinutes(group.get('heureOuverture')?.value);
  const fermeture = toMinutes(group.get('heureFermeture')?.value);
  const dureeMax = group.get('dureeMaxMinutes')?.value as number | null;
  if (ouverture === null || fermeture === null) {
    return null;
  }
  if (ouverture >= fermeture) {
    return { horaires: true };
  }
  const amplitude = fermeture - ouverture;
  if (dureeMax !== null && dureeMax > amplitude) {
    return { dureeAmplitude: { amplitude } };
  }
  return null;
};

/** US06 : paramétrage par le gérant des horaires, de la durée maximale et du temps de battement par type de salle. */
@Component({
  selector: 'app-gerant-regles',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    Alert,
    LoadingState,
    PageHero,
  ],
  templateUrl: './gerant-regles.html',
  styleUrl: './gerant-regles.scss',
})
export class GerantRegles {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly regleService = inject(RegleReservationService);
  private readonly notifications = inject(NotificationService);

  protected readonly formatDuree = formatDuree;
  protected readonly typeIcons = TYPE_SALLE_ICONS;

  /** null = chargement en cours. */
  protected readonly cartes = signal<CarteRegle[] | null>(null);
  protected readonly loadError = signal<string | null>(null);

  /** Vue d'ensemble, calculée sur les règles enregistrées (pas sur la saisie en cours). */
  protected readonly overview = computed(() => {
    const regles = (this.cartes() ?? []).map((c) => c.saved());
    if (regles.length === 0) {
      return null;
    }
    const configures = regles.filter((r) => !r.parDefaut).length;
    const plages = new Map<string, number>();
    regles.forEach((r) => {
      const key = `${r.heureOuverture} – ${r.heureFermeture}`;
      plages.set(key, (plages.get(key) ?? 0) + 1);
    });
    const [horaires] = [...plages.entries()].sort((a, b) => b[1] - a[1])[0];
    const plusLongue = regles.reduce((max, r) => (r.dureeMaxMinutes > max.dureeMaxMinutes ? r : max));
    return {
      configures,
      total: regles.length,
      horaires,
      horairesCommuns: plages.size === 1,
      dureeMax: plusLongue.dureeMaxMinutes,
      dureeMaxType: plusLongue.typeLibelle,
    };
  });

  constructor() {
    this.load();
  }

  /** Résumé lisible de la saisie en cours (mis à jour à chaque frappe). */
  protected summary(carte: CarteRegle): { plage: string | null; duree: string | null; battement: string | null } {
    const v = carte.form.getRawValue();
    const o = toMinutes(v.heureOuverture);
    const f = toMinutes(v.heureFermeture);
    const d = Number(v.dureeMaxMinutes);
    const b = Number(v.tempsBattementMinutes);
    return {
      plage: o !== null && f !== null && f > o ? `${v.heureOuverture} → ${v.heureFermeture} (${formatDuree(f - o)})` : null,
      duree: v.dureeMaxMinutes !== null && Number.isInteger(d) && d > 0 ? `${d} min = ${formatDuree(d)}` : null,
      battement: v.tempsBattementMinutes !== null && Number.isInteger(b) && b >= 0 ? `${b} min entre deux réservations` : null,
    };
  }

  /** Annule la saisie en cours : retour aux dernières valeurs enregistrées. */
  protected reset(carte: CarteRegle): void {
    const r = carte.saved();
    carte.error.set(null);
    carte.form.reset({
      heureOuverture: r.heureOuverture,
      heureFermeture: r.heureFermeture,
      dureeMaxMinutes: r.dureeMaxMinutes,
      tempsBattementMinutes: r.tempsBattementMinutes,
    });
  }

  protected load(): void {
    this.loadError.set(null);
    this.cartes.set(null);
    this.regleService.list().subscribe({
      next: (regles) => this.cartes.set(regles.map((r) => this.toCarte(r))),
      error: () => {
        this.cartes.set([]);
        this.loadError.set('Impossible de charger les règles de réservation.');
      },
    });
  }

  protected save(carte: CarteRegle): void {
    carte.error.set(null);
    if (carte.form.invalid) {
      carte.form.markAllAsTouched();
      return;
    }

    const value = carte.form.getRawValue();
    const request: RegleReservationRequest = {
      heureOuverture: value.heureOuverture,
      heureFermeture: value.heureFermeture,
      dureeMaxMinutes: Number(value.dureeMaxMinutes),
      tempsBattementMinutes: Number(value.tempsBattementMinutes),
    };

    carte.saving.set(true);
    this.regleService.save(carte.typeSalle, request).subscribe({
      next: (regle) => {
        carte.saving.set(false);
        carte.parDefaut.set(regle.parDefaut);
        carte.saved.set(regle);
        carte.updatedAt.set(regle.updatedAt);
        carte.form.markAsPristine();
        this.notifications.success(`Règles enregistrées pour « ${regle.typeLibelle} ».`);
      },
      error: (error: HttpErrorResponse) => this.onSaveError(carte, error),
    });
  }

  protected hasError(carte: CarteRegle, name: FieldName, error: string): boolean {
    return carte.form.controls[name].hasError(error);
  }

  protected serverError(carte: CarteRegle, name: FieldName): string | null {
    const value = carte.form.controls[name].errors?.['server'];
    return typeof value === 'string' ? value : null;
  }

  /** Erreur de cohérence entre champs, affichée sous le formulaire une fois l'utilisateur intervenu. */
  protected crossError(carte: CarteRegle): string | null {
    const form = carte.form;
    if (!form.touched && !form.dirty) {
      return null;
    }
    if (form.hasError('horaires')) {
      return 'L\'heure de fermeture doit être postérieure à l\'heure d\'ouverture.';
    }
    const amplitude = form.getError('dureeAmplitude')?.amplitude as number | undefined;
    if (amplitude !== undefined) {
      return `La durée maximale ne peut pas dépasser l'amplitude d'ouverture (${formatDuree(amplitude)}).`;
    }
    return null;
  }

  protected dureeHint(carte: CarteRegle): string | null {
    const value = carte.form.controls.dureeMaxMinutes.value;
    return value !== null && Number.isInteger(Number(value)) && Number(value) > 0 ? `soit ${formatDuree(Number(value))}` : null;
  }

  private toCarte(regle: RegleReservation): CarteRegle {
    const form: RegleForm = this.fb.group(
      {
        heureOuverture: [regle.heureOuverture, Validators.required],
        heureFermeture: [regle.heureFermeture, Validators.required],
        dureeMaxMinutes: this.fb.control<number | null>(regle.dureeMaxMinutes, [
          Validators.required,
          Validators.min(1),
          Validators.max(1440),
          Validators.pattern(/^\d+$/),
        ]),
        tempsBattementMinutes: this.fb.control<number | null>(regle.tempsBattementMinutes, [
          Validators.required,
          Validators.min(0),
          Validators.max(1440),
          Validators.pattern(/^\d+$/),
        ]),
      },
      { validators: regleReservationValidator },
    );
    return {
      typeSalle: regle.typeSalle,
      libelle: regle.typeLibelle,
      form,
      parDefaut: signal(regle.parDefaut),
      saved: signal(regle),
      updatedAt: signal(regle.updatedAt),
      saving: signal(false),
      error: signal(null),
    };
  }

  private onSaveError(carte: CarteRegle, error: HttpErrorResponse): void {
    carte.saving.set(false);
    const body = error.error as Partial<ApiError> | null;

    if (error.status === 0) {
      carte.error.set('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
    } else if (error.status === 400) {
      let mapped = false;
      for (const fe of body?.fieldErrors ?? []) {
        const control = carte.form.get(fe.field);
        if (control) {
          control.setErrors({ ...control.errors, server: fe.message });
          control.markAsTouched();
          mapped = true;
        }
      }
      if (!mapped) {
        carte.error.set(body?.message ?? 'Les règles sont invalides.');
      }
    } else if (error.status !== 401 && error.status !== 403) {
      carte.error.set('Une erreur est survenue. Veuillez réessayer plus tard.');
    }
  }
}
