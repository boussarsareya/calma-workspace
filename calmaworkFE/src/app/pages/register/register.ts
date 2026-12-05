import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';

import { ApiError, PROFIL_OPTIONS, Profil, RegisterRequest, UserResponse } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';
import { Alert } from '../../shared/alert/alert';

type FieldName = 'nom' | 'prenom' | 'email' | 'motDePasse' | 'profil';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly profils = PROFIL_OPTIONS;
  protected readonly profilIcons: Record<Profil, string> = {
    ETUDIANT: 'school',
    ELEVE_SECONDAIRE: 'auto_stories',
    DEVELOPPEUR: 'code',
    ENTREPRENEUR: 'business_center',
  };

  protected readonly form = this.fb.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    prenom: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    motDePasse: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    profil: this.fb.control<Profil | ''>('', Validators.required),
  });

  protected readonly submitting = signal(false);
  /** Affichage du mot de passe en clair (bouton œil). */
  protected readonly hidePassword = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  protected onSubmit(): void {
    this.errorMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.authService.register(this.form.getRawValue() as RegisterRequest).subscribe({
      next: (user) => this.onSuccess(user),
      error: (error: HttpErrorResponse) => this.onError(error),
    });
  }

  /** Vrai si le champ est invalide et que l'utilisateur l'a touché (ou tenté de soumettre). */
  protected showError(name: FieldName): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  protected hasError(name: FieldName, error: string): boolean {
    return this.form.controls[name].hasError(error);
  }

  protected selectProfile(profil: Profil): void {
    const control = this.form.controls.profil;
    control.setValue(profil);
    control.markAsDirty();
  }

  /** Message d'erreur renvoyé par le serveur pour ce champ (400 / 409), le cas échéant. */
  protected serverError(name: FieldName): string | null {
    const value = this.form.controls[name].errors?.['server'];
    return typeof value === 'string' ? value : null;
  }

  /** Compte créé : retour à la page de connexion, qui affiche le message de succès. */
  private onSuccess(user: UserResponse): void {
    this.submitting.set(false);
    this.form.reset({ profil: '' });
    void this.router.navigate(['/login'], { queryParams: { registered: '1', email: user.email } });
  }

  private onError(error: HttpErrorResponse): void {
    this.submitting.set(false);
    const body = error.error as Partial<ApiError> | null;

    if (error.status === 0) {
      this.errorMessage.set('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
      return;
    }

    if (error.status === 400 || error.status === 409) {
      const fieldErrors = body?.fieldErrors ?? [];
      let mapped = false;
      for (const fe of fieldErrors) {
        const control = this.form.get(fe.field);
        if (control) {
          control.setErrors({ ...control.errors, server: fe.message });
          control.markAsTouched();
          mapped = true;
        }
      }
      if (!mapped) {
        this.errorMessage.set(body?.message ?? 'La demande est invalide.');
      }
      return;
    }

    this.errorMessage.set('Une erreur est survenue. Veuillez réessayer plus tard.');
  }
}
