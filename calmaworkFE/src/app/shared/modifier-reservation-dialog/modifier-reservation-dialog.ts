import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { EMPTY, Subscription, catchError, distinctUntilChanged, switchMap, tap } from 'rxjs';

import { ApiError } from '../../models/auth.models';
import { formatDuree, toMinutes } from '../../models/regle-reservation.models';
import {
  CreneauxValides,
  ModifierReservationRequest,
  Reservation,
  ReservationPreview,
  TYPE_RESERVATION_OPTIONS,
  TypeReservation,
} from '../../models/reservation.models';
import { formatMontant } from '../../models/tarif.models';
import { ReservationService } from '../../services/reservation.service';
import { Alert } from '../alert/alert';

export interface ModifierReservationDialogData {
  reservation: Reservation;
}

type Ecran = 'formulaire' | 'apercu' | 'confirmation';

interface DebutOption {
  heure: string;
  disponible: boolean;
}

/**
 * US1 — Modification d'une réservation CONFIRMEE future.
 * Flux en 3 écrans : formulaire pré-rempli → aperçu tarif → confirmation.
 * Se ferme avec la réservation mise à jour ou undefined si l'utilisateur annule.
 */
@Component({
  selector: 'app-modifier-reservation-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './modifier-reservation-dialog.html',
  styleUrl: './modifier-reservation-dialog.scss',
})
export class ModifierReservationDialog {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly reservationService = inject(ReservationService);
  private readonly dialogRef = inject<MatDialogRef<ModifierReservationDialog, Reservation>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly data = inject<ModifierReservationDialogData>(MAT_DIALOG_DATA);

  protected readonly r = this.data.reservation;
  protected readonly types = TYPE_RESERVATION_OPTIONS;
  protected readonly today = isoToday();
  protected readonly formatMontant = formatMontant;
  protected readonly formatDureeMin = formatDuree;

  protected readonly ecran = signal<Ecran>('formulaire');
  protected readonly creneaux = signal<CreneauxValides | null>(null);
  protected readonly creneauxLoading = signal(false);
  protected readonly creneauxError = signal<string | null>(null);
  protected readonly heureDebut = signal<string | null>(this.r.heureDebut);
  protected readonly heureFin = signal<string | null>(this.r.heureFin);
  protected readonly apercu = signal<ReservationPreview | null>(null);
  protected readonly apercuLoading = signal(false);
  protected readonly submitting = signal(false);
  protected readonly confirmation = signal<Reservation | null>(null);
  protected readonly errorMessages = signal<string[]>([]);

  protected readonly form = this.fb.group({
    date: [this.r.date >= this.today ? this.r.date : this.today, Validators.required],
    typeReservation: this.fb.control<TypeReservation>(this.r.typeReservation),
    nombreParticipants: this.fb.control<number | null>(this.r.nombreParticipants),
  });

  protected readonly debuts = computed<DebutOption[]>(() => {
    const c = this.creneaux();
    if (!c) return [];
    const disponibles = new Set(c.creneaux.map((x) => x.heureDebut));
    const heures = new Set(disponibles);
    const ouverture = toMinutes(c.regles.heureOuverture)!;
    const fermeture = toMinutes(c.regles.heureFermeture)!;
    for (let m = ouverture; m + c.regles.pasMinutes <= fermeture; m += c.regles.pasMinutes) {
      heures.add(hhmm(m));
    }
    return [...heures].sort().map((heure) => ({ heure, disponible: disponibles.has(heure) }));
  });

  protected readonly fins = computed<string[]>(() => {
    const debut = this.heureDebut();
    return this.creneaux()?.creneaux.find((c) => c.heureDebut === debut)?.heuresFin ?? [];
  });

  protected readonly dureeChoisie = computed(() => {
    const d = toMinutes(this.heureDebut());
    const f = toMinutes(this.heureFin());
    return d !== null && f !== null ? formatDuree(f - d) : null;
  });

  protected readonly peutContinuer = computed(
    () => this.heureDebut() !== null && this.heureFin() !== null && this.form.valid,
  );

  private creneauxSub?: Subscription;

  constructor() {
    this.appliquerType(this.form.controls.typeReservation.value);
    this.form.controls.typeReservation.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((type) => this.appliquerType(type));

    // Recharge les créneaux à chaque changement de date ou participants
    this.form.valueChanges
      .pipe(
        distinctUntilChanged((a, b) => a.date === b.date && a.nombreParticipants === b.nombreParticipants),
        tap(() => {
          this.heureDebut.set(null);
          this.heureFin.set(null);
          this.reinitCreneaux(true);
        }),
        switchMap(() => {
          const c = this.criteres();
          if (!c) {
            this.creneauxLoading.set(false);
            return EMPTY;
          }
          return this.reservationService.creneauxValides(this.r.salleId, c.date, c.participants).pipe(
            catchError((err: HttpErrorResponse) => {
              this.creneauxLoading.set(false);
              this.creneauxError.set(this.messageErreur(err, 'Impossible de charger les créneaux disponibles.'));
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((creneaux) => {
        this.creneauxLoading.set(false);
        this.creneaux.set(creneaux);
        this.preselectionner();
      });

    // Chargement initial des créneaux
    this.loadCreneaux();
  }

  protected isGroupe(): boolean {
    return this.form.controls.typeReservation.value === 'GROUPE';
  }

  protected choisirDebut(option: DebutOption): void {
    if (!option.disponible) return;
    this.heureDebut.set(option.heure);
    this.heureFin.set(null);
  }

  protected choisirFin(fin: string): void {
    this.heureFin.set(fin);
  }

  protected demanderApercu(): void {
    if (!this.peutContinuer()) {
      this.form.markAllAsTouched();
      return;
    }
    const req = this.requete();
    if (!req) return;
    this.apercuLoading.set(true);
    this.errorMessages.set([]);
    this.reservationService
      .previewModification(req)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (preview) => {
          this.apercuLoading.set(false);
          this.apercu.set(preview);
          this.ecran.set('apercu');
        },
        error: (err: HttpErrorResponse) => {
          this.apercuLoading.set(false);
          this.errorMessages.set([this.messageErreur(err, 'Impossible de calculer le récapitulatif.')]);
        },
      });
  }

  protected retournerAuFormulaire(): void {
    this.ecran.set('formulaire');
    this.apercu.set(null);
  }

  protected onSubmit(): void {
    if (this.submitting()) return;
    const req = this.requete();
    if (!req) return;
    this.submitting.set(true);
    this.errorMessages.set([]);
    this.reservationService
      .modifier(this.r.id, req)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (created) => {
          this.submitting.set(false);
          this.confirmation.set(created);
          this.ecran.set('confirmation');
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          this.ecran.set('formulaire');
          this.errorMessages.set([this.messageErreur(err, 'Une erreur est survenue. Veuillez réessayer plus tard.')]);
        },
      });
  }

  protected close(): void {
    this.dialogRef.close(this.confirmation() ?? undefined);
  }

  protected cancel(): void {
    this.dialogRef.close(undefined);
  }

  protected formatDate(iso: string): string {
    const [y, m, d] = iso.split('-').map(Number);
    const label = new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  }

  protected hasError(name: 'date' | 'nombreParticipants', error: string): boolean {
    return this.form.controls[name].hasError(error);
  }

  private loadCreneaux(): void {
    const c = this.criteres();
    if (!c) return;
    this.creneauxLoading.set(true);
    this.creneauxSub?.unsubscribe();
    this.creneauxSub = this.reservationService
      .creneauxValides(this.r.salleId, c.date, c.participants)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (creneaux) => {
          this.creneauxLoading.set(false);
          this.creneaux.set(creneaux);
          this.preselectionner();
        },
        error: (err: HttpErrorResponse) => {
          this.creneauxLoading.set(false);
          this.creneauxError.set(this.messageErreur(err, 'Impossible de charger les créneaux disponibles.'));
        },
      });
  }

  private preselectionner(): void {
    const creneau = this.creneaux()?.creneaux.find((c) => c.heureDebut === this.r.heureDebut);
    if (creneau && this.heureDebut() === null) {
      this.heureDebut.set(creneau.heureDebut);
      if (this.r.heureFin && creneau.heuresFin.includes(this.r.heureFin)) {
        this.heureFin.set(this.r.heureFin);
      }
    }
  }

  private criteres(): { date: string; participants: number } | null {
    const { date, nombreParticipants } = this.form.getRawValue();
    const participants = this.isGroupe() ? nombreParticipants : 1;
    if (!date || date < this.today || participants === null || this.form.controls.nombreParticipants.invalid) {
      return null;
    }
    return { date, participants };
  }

  private requete(): ModifierReservationRequest | null {
    const c = this.criteres();
    const debut = this.heureDebut();
    const fin = this.heureFin();
    if (!c || !debut || !fin) return null;
    return {
      salleId: this.r.salleId,
      date: c.date,
      heureDebut: debut,
      heureFin: fin,
      typeReservation: this.form.controls.typeReservation.value,
      nombreParticipants: c.participants,
    };
  }

  private reinitCreneaux(chargement: boolean): void {
    this.creneaux.set(null);
    this.creneauxError.set(null);
    this.creneauxLoading.set(chargement);
  }

  private appliquerType(type: TypeReservation): void {
    const control = this.form.controls.nombreParticipants;
    if (type === 'GROUPE') {
      control.setValidators([Validators.required, Validators.min(2)]);
      if (control.value === 1) control.setValue(null, { emitEvent: false });
    } else {
      control.clearValidators();
      control.setValue(1, { emitEvent: false });
    }
    control.updateValueAndValidity({ emitEvent: false });
  }

  private messageErreur(err: HttpErrorResponse, defaut: string): string {
    if (err.status === 0) return 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.';
    const body = err.error as Partial<ApiError> | null;
    const details = (body?.fieldErrors ?? []).map((fe) => fe.message);
    return details.length ? details.join(' ') : (body?.message ?? defaut);
  }
}

function isoToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hhmm(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
