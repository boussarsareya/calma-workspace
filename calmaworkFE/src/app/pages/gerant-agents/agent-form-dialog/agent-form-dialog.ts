import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable } from 'rxjs';

import { AGENT_ROLE_OPTIONS, Agent, AgentRole, CreateAgentRequest } from '../../../models/agent.models';
import { ApiError } from '../../../models/auth.models';
import { AgentService } from '../../../services/agent.service';
import { Alert } from '../../../shared/alert/alert';

export interface AgentFormDialogData {
  /** Absent : création ; présent : modification des informations. */
  agent?: Agent;
}

type FieldName = 'nom' | 'prenom' | 'email' | 'motDePasse' | 'role';

/** Panneau latéral de création / modification d'un agent. Se ferme avec l'agent enregistré. */
@Component({
  selector: 'app-agent-form-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatIconModule, MatProgressSpinnerModule, Alert],
  templateUrl: './agent-form-dialog.html',
  styleUrl: './agent-form-dialog.scss',
})
export class AgentFormDialog {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly agentService = inject(AgentService);
  private readonly dialogRef = inject<MatDialogRef<AgentFormDialog, Agent>>(MatDialogRef);
  protected readonly data = inject<AgentFormDialogData>(MAT_DIALOG_DATA);

  protected readonly isEdit = !!this.data.agent;
  protected readonly roles = AGENT_ROLE_OPTIONS;

  protected readonly form = this.fb.group({
    nom: [this.data.agent?.nom ?? '', [Validators.required, Validators.maxLength(100)]],
    prenom: [this.data.agent?.prenom ?? '', [Validators.required, Validators.maxLength(100)]],
    email: [this.data.agent?.email ?? '', [Validators.required, Validators.email, Validators.maxLength(150)]],
    // Le mot de passe temporaire n'existe qu'à la création (l'API de modification ne le change pas)
    motDePasse: ['', this.isEdit ? [] : [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    role: this.fb.control<AgentRole | ''>(this.data.agent?.role ?? '', Validators.required),
  });

  protected readonly hidePassword = signal(true);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected onSubmit(): void {
    this.errorMessage.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const base = { nom: v.nom.trim(), prenom: v.prenom.trim(), email: v.email.trim(), role: v.role as AgentRole };
    const request$: Observable<Agent> = this.isEdit
      ? this.agentService.update(this.data.agent!.id, base)
      : this.agentService.create({ ...base, motDePasse: v.motDePasse } as CreateAgentRequest);

    this.submitting.set(true);
    request$.subscribe({
      next: (agent) => {
        this.submitting.set(false);
        this.dialogRef.close(agent);
      },
      error: (error: HttpErrorResponse) => this.onError(error),
    });
  }

  protected hasError(name: FieldName, error: string): boolean {
    return this.form.controls[name].hasError(error);
  }

  protected serverError(name: FieldName): string | null {
    const value = this.form.controls[name].errors?.['server'];
    return typeof value === 'string' ? value : null;
  }

  private onError(error: HttpErrorResponse): void {
    this.submitting.set(false);
    const body = error.error as Partial<ApiError> | null;
    if (error.status === 0) {
      this.errorMessage.set('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
    } else if (error.status === 404) {
      this.errorMessage.set('Cet agent n\'existe plus. Fermez le panneau et actualisez la liste.');
    } else if (error.status === 400 || error.status === 409) {
      let mapped = false;
      for (const fe of body?.fieldErrors ?? []) {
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
    } else if (error.status !== 401 && error.status !== 403) {
      this.errorMessage.set('Une erreur est survenue. Veuillez réessayer plus tard.');
    }
  }
}
