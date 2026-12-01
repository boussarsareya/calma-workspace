import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiError, PROFIL_OPTIONS, Profil, ROLE_LABELS, UserResponse } from '../../models/auth.models';
import { ProfilService } from '../../services/profil.service';
import { Alert } from '../../shared/alert/alert';

type InfoField = 'nom' | 'prenom' | 'email' | 'profil';
type PasswordField = 'ancienMotDePasse' | 'nouveauMotDePasse' | 'confirmation';

/** La confirmation doit être identique au nouveau mot de passe. */
function confirmationIdentique(group: AbstractControl): ValidationErrors | null {
  const nouveau = group.get('nouveauMotDePasse')?.value as string;
  const confirmation = group.get('confirmation')?.value as string;
  return confirmation && nouveau !== confirmation ? { confirmation: true } : null;
}

/**
 * Extension 10 : « Mon profil ». Chaque utilisateur connecté modifie ses informations (nom, prénom, email et,
 * pour un inscrit, son profil) et son mot de passe. Le rôle est affiché mais jamais modifiable.
 */
@Component({
  selector: 'app-profil',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './profil.html',
  styleUrl: './profil.scss',
})
export class ProfilPage {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly profilService = inject(ProfilService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly profils = PROFIL_OPTIONS;
  protected readonly roleLabels = ROLE_LABELS;

  protected readonly user = signal<UserResponse | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);

  protected readonly infoForm = this.fb.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    prenom: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    profil: this.fb.control<Profil | ''>(''),
  });
  protected readonly infoSaving = signal(false);
  protected readonly infoSuccess = signal<string | null>(null);
  protected readonly infoError = signal<string | null>(null);

  protected readonly passwordForm = this.fb.group(
    {
      ancienMotDePasse: ['', Validators.required],
      nouveauMotDePasse: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmation: ['', Validators.required],
    },
    { validators: confirmationIdentique },
  );
  protected readonly passwordSaving = signal(false);
  protected readonly passwordSuccess = signal<string | null>(null);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly hidePasswords = signal(true);

  constructor() {
    this.load();
  }

  protected isInscrit(): boolean {
    return this.user()?.role === 'INSCRIT';
  }

  protected load(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.profilService
      .get()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (user) => {
          this.fill(user);
          this.loading.set(false);
        },
        error: () => {
          this.loadError.set(true);
          this.loading.set(false);
        },
      });
  }

  protected saveInfos(): void {
    this.infoSuccess.set(null);
    this.infoError.set(null);
    if (this.infoForm.invalid) {
      this.infoForm.markAllAsTouched();
      return;
    }
    const v = this.infoForm.getRawValue();
    this.infoSaving.set(true);
    this.profilService
      .update({
        nom: v.nom.trim(),
        prenom: v.prenom.trim(),
        email: v.email.trim(),
        profil: this.isInscrit() ? (v.profil as Profil) : null,
      })
      .subscribe({
        next: (res) => {
          this.infoSaving.set(false);
          this.fill(res.user);
          this.infoSuccess.set(
            res.session ? `${res.message} Votre nouvel email sera utilisé pour vos prochaines connexions.` : res.message,
          );
        },
        error: (error: HttpErrorResponse) => {
          this.infoSaving.set(false);
          this.infoError.set(this.applyServerErrors(error, this.infoForm));
        },
      });
  }

  protected changePassword(): void {
    this.passwordSuccess.set(null);
    this.passwordError.set(null);
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const v = this.passwordForm.getRawValue();
    this.passwordSaving.set(true);
    this.profilService
      .changePassword({ ancienMotDePasse: v.ancienMotDePasse, nouveauMotDePasse: v.nouveauMotDePasse })
      .subscribe({
        next: () => {
          this.passwordSaving.set(false);
          this.passwordForm.reset();
          this.passwordSuccess.set('Votre mot de passe a été modifié.');
        },
        error: (error: HttpErrorResponse) => {
          this.passwordSaving.set(false);
          this.passwordError.set(this.applyServerErrors(error, this.passwordForm));
        },
      });
  }

  protected infoHasError(name: InfoField, error: string): boolean {
    return this.infoForm.controls[name].hasError(error);
  }

  protected passwordHasError(name: PasswordField, error: string): boolean {
    return this.passwordForm.controls[name].hasError(error);
  }

  protected serverError(form: FormGroup, name: string): string | null {
    const value = form.get(name)?.errors?.['server'];
    return typeof value === 'string' ? value : null;
  }

  protected confirmationMismatch(): boolean {
    return this.passwordForm.hasError('confirmation') && this.passwordForm.controls.confirmation.touched;
  }

  private fill(user: UserResponse): void {
    this.user.set(user);
    // Le profil est obligatoire pour un inscrit, absent pour le gérant et les agents
    const profil = this.infoForm.controls.profil;
    profil.setValidators(user.role === 'INSCRIT' ? Validators.required : null);
    this.infoForm.reset({ nom: user.nom, prenom: user.prenom, email: user.email, profil: user.profil ?? '' });
  }

  /** Erreurs par champ sous les champs ; retourne le message général à afficher (ou null). */
  private applyServerErrors(error: HttpErrorResponse, form: FormGroup): string | null {
    const body = error.error as Partial<ApiError> | null;
    if (error.status === 0) {
      return 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.';
    }
    if (error.status === 400 || error.status === 409) {
      let mapped = false;
      for (const fe of body?.fieldErrors ?? []) {
        const control = form.get(fe.field);
        if (control) {
          control.setErrors({ ...control.errors, server: fe.message });
          control.markAsTouched();
          mapped = true;
        }
      }
      if (error.status === 409) {
        return 'Cet email est déjà utilisé par un autre compte.';
      }
      return mapped ? null : (body?.message ?? 'La demande est invalide.');
    }
    // 401 : l'intercepteur ramène à la connexion ; 403 : page « accès refusé »
    return error.status === 401 || error.status === 403 ? null : 'Une erreur est survenue. Veuillez réessayer plus tard.';
  }
}
