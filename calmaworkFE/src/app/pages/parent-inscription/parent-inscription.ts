import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { ApiError } from '../../models/auth.models';
import { API_BASE_URL } from '../../services/auth.service';
import { Alert } from '../../shared/alert/alert';

interface InvitationInfo {
  emailParent: string;
  eleveNom: string;
}

/** Lien reçu par e-mail : le parent choisit le mot de passe de son compte pour suivre son enfant. */
@Component({
  selector: 'app-parent-inscription',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './parent-inscription.html',
  styleUrl: '../register/register.scss',
})
export class ParentInscription implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly token = inject(ActivatedRoute).snapshot.paramMap.get('token') ?? '';

  protected readonly info = signal<InvitationInfo | null>(null);
  protected readonly loading = signal(true);
  protected readonly submitting = signal(false);
  protected readonly hidePassword = signal(true);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.group({
    prenom: ['', [Validators.required, Validators.maxLength(100)]],
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    motDePasse: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
  });

  ngOnInit(): void {
    this.http.get<InvitationInfo>(`${API_BASE_URL}/auth/parent/invitation/${encodeURIComponent(this.token)}`).subscribe({
      next: (info) => {
        this.info.set(info);
        this.loading.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.errorMessage.set(this.message(e));
        this.loading.set(false);
      },
    });
  }

  protected onSubmit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.http.post<void>(`${API_BASE_URL}/auth/parent/activation`, { token: this.token, ...this.form.getRawValue() }).subscribe({
      next: () => {
        void this.router.navigate(['/login'], {
          queryParams: { registered: '1', email: this.info()?.emailParent, returnUrl: '/parent/autorisations' },
        });
      },
      error: (e: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(this.message(e));
      },
    });
  }

  private message(e: HttpErrorResponse): string {
    if (e.status === 0) return 'Impossible de joindre le serveur. Réessayez plus tard.';
    const body = e.error as Partial<ApiError> | null;
    return body?.fieldErrors?.[0]?.message ?? body?.message ?? 'Une erreur est survenue. Veuillez réessayer.';
  }
}
