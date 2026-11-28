import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';

import { AGENT_ROLE_OPTIONS, Agent, AgentRole, CreateAgentRequest } from '../../models/agent.models';
import { ApiError, ROLE_LABELS } from '../../models/auth.models';
import { AgentService } from '../../services/agent.service';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { NotificationService } from '../../services/notification.service';
import { Alert } from '../../shared/alert/alert';
import { EmptyState } from '../../shared/empty-state/empty-state';
import { LoadingState } from '../../shared/loading-state/loading-state';

type FieldName = 'nom' | 'prenom' | 'email' | 'motDePasse' | 'role';

/** Page du gérant : création des comptes agents et activation / désactivation. */
@Component({
  selector: 'app-gerant-agents',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatTableModule,
    Alert,
    EmptyState,
    LoadingState,
  ],
  templateUrl: './gerant-agents.html',
  styleUrl: './gerant-agents.scss',
})
export class GerantAgents {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly agentService = inject(AgentService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  protected readonly roles = AGENT_ROLE_OPTIONS;
  protected readonly columns = ['agent', 'role', 'statut', 'actions'];

  protected readonly form = this.fb.group({
    nom: ['', [Validators.required, Validators.maxLength(100)]],
    prenom: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    motDePasse: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    role: this.fb.control<AgentRole | ''>('', Validators.required),
  });

  /** Permet de remettre le formulaire à l'état « non soumis » (sinon Material réaffiche les erreurs). */
  private readonly formDirective = viewChild(FormGroupDirective);

  /** null = chargement en cours. */
  protected readonly agents = signal<Agent[] | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly hidePassword = signal(true);

  constructor() {
    this.loadAgents();
  }

  protected loadAgents(): void {
    this.loadError.set(null);
    this.agents.set(null);
    this.agentService.list().subscribe({
      next: (agents) => this.agents.set(agents),
      error: () => {
        this.agents.set([]);
        this.loadError.set('Impossible de charger la liste des agents.');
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
    this.agentService.create(this.form.getRawValue() as CreateAgentRequest).subscribe({
      next: (agent) => {
        this.submitting.set(false);
        this.agents.update((list) => [agent, ...(list ?? [])]);
        this.formDirective()?.resetForm({ role: '' });
        this.notifications.success(`Le compte de ${agent.prenom} ${agent.nom} a été créé.`);
      },
      error: (error: HttpErrorResponse) => this.onCreateError(error),
    });
  }

  protected toggle(agent: Agent): void {
    if (agent.actif) {
      this.confirmDialog
        .confirm({
          title: 'Désactiver ce compte ?',
          message: `${agent.prenom} ${agent.nom} ne pourra plus se connecter tant que son compte est désactivé.`,
          confirmLabel: 'Désactiver',
          destructive: true,
        })
        .subscribe((confirmed) => {
          if (confirmed) {
            this.updateStatus(agent, false);
          }
        });
    } else {
      this.updateStatus(agent, true);
    }
  }

  protected roleLabel(role: AgentRole): string {
    return ROLE_LABELS[role];
  }

  protected hasError(name: FieldName, error: string): boolean {
    return this.form.controls[name].hasError(error);
  }

  /** Message renvoyé par le serveur pour ce champ (400 / 409), le cas échéant. */
  protected serverError(name: FieldName): string | null {
    const value = this.form.controls[name].errors?.['server'];
    return typeof value === 'string' ? value : null;
  }

  private updateStatus(agent: Agent, actif: boolean): void {
    this.agentService.setActif(agent.id, actif).subscribe({
      next: (updated) => {
        this.agents.update((list) => (list ?? []).map((a) => (a.id === updated.id ? updated : a)));
        this.notifications.success(
          actif ? `Le compte de ${agent.prenom} ${agent.nom} est réactivé.` : `Le compte de ${agent.prenom} ${agent.nom} est désactivé.`,
        );
      },
      error: () => this.notifications.error('La modification du compte a échoué. Réessayez.'),
    });
  }

  private onCreateError(error: HttpErrorResponse): void {
    this.submitting.set(false);
    const body = error.error as Partial<ApiError> | null;

    if (error.status === 0) {
      this.errorMessage.set('Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.');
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
      // 401 et 403 sont déjà gérés par l'intercepteur (redirections)
      this.errorMessage.set('Une erreur est survenue. Veuillez réessayer plus tard.');
    }
  }
}
