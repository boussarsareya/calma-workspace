import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ApiError, RegisterRequest, UserRole } from '../auth.models';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  protected readonly profiles: { value: UserRole; label: string; detail: string; icon: string }[] = [
    { value: 'ETUDIANT', label: 'Étudiant', detail: 'Université et enseignement supérieur', icon: '01' },
    { value: 'ELEVE_SECONDAIRE', label: 'Élève', detail: 'Collège et lycée', icon: '02' },
    { value: 'DEVELOPPEUR', label: 'Développeur', detail: 'Indépendant ou en équipe', icon: '03' },
    { value: 'ENTREPRENEUR', label: 'Entrepreneur', detail: 'Projet, activité ou entreprise', icon: '04' },
  ];

  protected readonly form = this.formBuilder.nonNullable.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    role: this.formBuilder.control<UserRole | ''>('', Validators.required),
  });

  protected submitting = false;
  protected successMessage = '';
  protected errorMessage = '';

  protected submit(): void {
    const values = this.form.getRawValue();
    this.form.patchValue({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
    });
    this.form.markAllAsTouched();
    this.successMessage = '';
    this.errorMessage = '';
    if (this.form.invalid || this.submitting) return;

    const formValue = this.form.getRawValue();
    const request: RegisterRequest = {
      ...formValue,
      firstName: formValue.firstName.trim(),
      lastName: formValue.lastName.trim(),
      email: formValue.email.trim(),
      role: formValue.role as UserRole,
    };

    this.submitting = true;
    this.authService.register(request)
      .pipe(finalize(() => this.submitting = false))
      .subscribe({
        next: (response) => {
          this.successMessage = response.message;
          this.form.reset({ firstName: '', lastName: '', email: '', password: '', role: '' });
        },
        error: (error: HttpErrorResponse) => {
          const apiError = error.error as ApiError | null;
          this.errorMessage = apiError?.message ?? 'Une erreur est survenue. Réessayez dans un instant.';
        },
      });
  }

  protected showError(controlName: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[controlName];
    return control.invalid && (control.touched || control.dirty);
  }
}