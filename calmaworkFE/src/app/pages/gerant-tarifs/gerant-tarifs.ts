import { HttpErrorResponse } from '@angular/common/http';
import { Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';

import { ApiError } from '../../models/auth.models';
import { TYPE_SALLE_ICONS } from '../../models/equipement-icons';
import { formatDuree } from '../../models/regle-reservation.models';
import { TypeSalle } from '../../models/salle.models';
import { Tarif, formatMontant, meilleurTarif } from '../../models/tarif.models';
import { NotificationService } from '../../services/notification.service';
import { TarifService } from '../../services/tarif.service';
import { Alert } from '../../shared/alert/alert';
import { LoadingState } from '../../shared/loading-state/loading-state';
import { PageHero } from '../../shared/page-hero/page-hero';

type FieldName = 'tarifHoraire' | 'tarifJournalier';

type TarifForm = FormGroup<{
  tarifHoraire: FormControl<number | null>;
  tarifJournalier: FormControl<number | null>;
}>;

interface CarteTarif {
  typeSalle: TypeSalle;
  libelle: string;
  form: TarifForm;
  saved: WritableSignal<Tarif>;
  error: WritableSignal<string | null>;
}

/** Durée d'exemple affichée dans l'aperçu de chaque carte. */
const DUREE_EXEMPLE_MINUTES = 180;
/** Montant positif, 3 décimales au plus (millimes). */
const MONTANT_PATTERN = /^\d+([.,]\d{1,3})?$/;

/** Le tarif journalier ne peut pas être inférieur au tarif horaire (même règle que le serveur). */
function journalierAuMoinsHoraire(group: AbstractControl): ValidationErrors | null {
  const h = Number(group.get('tarifHoraire')?.value);
  const j = Number(group.get('tarifJournalier')?.value);
  return group.get('tarifHoraire')?.value != null && group.get('tarifJournalier')?.value != null && j < h
    ? { journalierInferieur: true }
    : null;
}

/**
 * US14 : le gérant définit le tarif horaire et le tarif journalier de chaque type de salle.
 * Un seul bouton enregistre toutes les cartes modifiées. Les nouveaux tarifs ne s'appliquent qu'aux
 * nouvelles réservations : les montants déjà enregistrés ne sont jamais recalculés.
 */
@Component({
  selector: 'app-gerant-tarifs',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatIconModule, MatProgressSpinnerModule, Alert, LoadingState, PageHero],
  templateUrl: './gerant-tarifs.html',
  styleUrl: './gerant-tarifs.scss',
})
export class GerantTarifs {
  private readonly fb = inject(FormBuilder);
  private readonly tarifService = inject(TarifService);
  private readonly notifications = inject(NotificationService);

  protected readonly typeIcons = TYPE_SALLE_ICONS;
  protected readonly formatMontant = formatMontant;
  protected readonly dureeExemple = formatDuree(DUREE_EXEMPLE_MINUTES);

  /** null = chargement en cours. */
  protected readonly cartes = signal<CarteTarif[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly successMessage = signal<string | null>(null);
  /** Incrémenté à chaque saisie : recalcule les computed qui lisent l'état des formulaires. */
  private readonly version = signal(0);

  protected readonly nbModifiees = computed(() => {
    this.version();
    return (this.cartes() ?? []).filter((c) => c.form.dirty).length;
  });
  protected readonly nbConfigures = computed(() => (this.cartes() ?? []).filter((c) => c.saved().configure).length);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadError.set(null);
    this.cartes.set(null);
    this.tarifService.list().subscribe({
      next: (tarifs) => this.cartes.set(tarifs.map((t) => this.toCarte(t))),
      error: () => {
        this.cartes.set([]);
        this.loadError.set('Impossible de charger les tarifs.');
      },
    });
  }

  /** Enregistre toutes les cartes modifiées ; les erreurs restent sur la carte concernée. */
  protected saveAll(): void {
    this.successMessage.set(null);
    const modifiees = (this.cartes() ?? []).filter((c) => c.form.dirty);
    modifiees.forEach((c) => c.error.set(null));
    if (modifiees.length === 0) {
      return;
    }
    const invalides = modifiees.filter((c) => c.form.invalid);
    if (invalides.length > 0) {
      invalides.forEach((c) => c.form.markAllAsTouched());
      return;
    }

    this.saving.set(true);
    const requetes: Observable<boolean>[] = modifiees.map((carte) => {
      const v = carte.form.getRawValue();
      return this.tarifService
        .save(carte.typeSalle, { tarifHoraire: toNumber(v.tarifHoraire), tarifJournalier: toNumber(v.tarifJournalier) })
        .pipe(
          map((tarif) => {
            carte.saved.set(tarif);
            carte.form.reset({ tarifHoraire: tarif.tarifHoraire, tarifJournalier: tarif.tarifJournalier });
            return true;
          }),
          catchError((error: HttpErrorResponse) => {
            this.onSaveError(carte, error);
            return of(false);
          }),
        );
    });

    forkJoin(requetes).subscribe((resultats) => {
      this.saving.set(false);
      this.version.update((v) => v + 1);
      const ok = resultats.filter(Boolean).length;
      if (ok > 0) {
        const message =
          `${ok} tarif${ok > 1 ? 's' : ''} enregistré${ok > 1 ? 's' : ''}. ` +
          'Ils s\'appliquent aux nouvelles réservations ; les réservations existantes gardent leur montant.';
        this.successMessage.set(message);
        this.notifications.success(`${ok} tarif${ok > 1 ? 's' : ''} enregistré${ok > 1 ? 's' : ''}.`);
      }
    });
  }

  protected cancel(): void {
    for (const c of this.cartes() ?? []) {
      const t = c.saved();
      c.error.set(null);
      c.form.reset({ tarifHoraire: t.tarifHoraire, tarifJournalier: t.tarifJournalier });
    }
    this.version.update((v) => v + 1);
  }

  /** Aperçu de la saisie en cours : prix d'une réservation d'exemple et seuil du tarif journalier. */
  protected apercu(carte: CarteTarif): { exemple: string; seuil: string } | null {
    this.version();
    const v = carte.form.getRawValue();
    if (carte.form.invalid || v.tarifHoraire == null || v.tarifJournalier == null) {
      return null;
    }
    const h = toNumber(v.tarifHoraire);
    const j = toNumber(v.tarifJournalier);
    const calcul = meilleurTarif(h, j, DUREE_EXEMPLE_MINUTES);
    const seuilMinutes = Math.ceil((j / h) * 60);
    return {
      exemple: `${formatMontant(calcul.montant)} (${calcul.mode === 'JOURNALIER' ? 'tarif journalier' : 'tarif horaire'})`,
      seuil: seuilMinutes >= 24 * 60 ? 'Le tarif horaire s\'applique toujours sur une journée.'
        : `Au-delà de ${formatDuree(seuilMinutes)}, le tarif journalier est appliqué.`,
    };
  }

  protected onInput(): void {
    this.successMessage.set(null);
    this.version.update((v) => v + 1);
  }

  protected hasError(carte: CarteTarif, name: FieldName, error: string): boolean {
    return carte.form.controls[name].hasError(error);
  }

  protected serverError(carte: CarteTarif, name: FieldName): string | null {
    const value = carte.form.controls[name].errors?.['server'];
    return typeof value === 'string' ? value : null;
  }

  protected crossError(carte: CarteTarif): boolean {
    return carte.form.hasError('journalierInferieur') && (carte.form.touched || carte.form.dirty);
  }

  private toCarte(tarif: Tarif): CarteTarif {
    const montant = [Validators.required, Validators.min(0.1), Validators.max(100000), Validators.pattern(MONTANT_PATTERN)];
    const form: TarifForm = this.fb.group(
      {
        tarifHoraire: this.fb.control<number | null>(tarif.tarifHoraire, montant),
        tarifJournalier: this.fb.control<number | null>(tarif.tarifJournalier, montant),
      },
      { validators: journalierAuMoinsHoraire },
    );
    return { typeSalle: tarif.typeSalle, libelle: tarif.typeLibelle, form, saved: signal(tarif), error: signal(null) };
  }

  private onSaveError(carte: CarteTarif, error: HttpErrorResponse): void {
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
        carte.error.set(body?.message ?? 'Les tarifs sont invalides.');
      }
    } else if (error.status !== 401 && error.status !== 403) {
      carte.error.set('Une erreur est survenue. Veuillez réessayer plus tard.');
    }
  }
}

/** Accepte la virgule décimale (« 12,5 »). */
function toNumber(value: number | string | null): number {
  return Number(String(value).replace(',', '.'));
}
