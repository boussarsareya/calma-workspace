import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { AutorisationInfo, DecisionAutorisationRequest } from '../../models/autorisation.models';
import { AutorisationService } from '../../services/autorisation.service';

export interface DecisionDialogData {
  autorisation: AutorisationInfo;
  decision: 'APPROUVEE' | 'REFUSEE';
}

/**
 * Non utilisé — l'autorisation parentale se fait désormais via la page publique /autorisation/:token.
 * Conservé uniquement pour éviter des erreurs de compilation sur les imports résiduels.
 */
@Component({
  selector: 'app-decision-autorisation-dialog',
  imports: [ReactiveFormsModule, MatDialogModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './decision-autorisation-dialog.html',
  styleUrl: './decision-autorisation-dialog.scss',
})
export class DecisionAutorisationDialog {
  private readonly autorisationService = inject(AutorisationService);
  private readonly dialogRef = inject<MatDialogRef<DecisionAutorisationDialog, AutorisationInfo>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly data = inject<DecisionDialogData>(MAT_DIALOG_DATA);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly submitting = signal(false);
  protected readonly errorMsg = signal<string | null>(null);

  protected readonly form = this.fb.group({
    commentaire: this.fb.control(''),
  });

  get a(): AutorisationInfo {
    return this.data.autorisation;
  }

  get isApprouver(): boolean {
    return this.data.decision === 'APPROUVEE';
  }

  protected confirmer(): void {
    if (this.submitting()) return;
    this.submitting.set(true);
    this.errorMsg.set(null);

    const request: DecisionAutorisationRequest = {
      decision: this.data.decision,
      commentaire: this.form.value.commentaire || undefined,
    };

    this.autorisationService
      .prendreDecision(this.a.token, request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.submitting.set(false);
          this.dialogRef.close(updated);
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          this.errorMsg.set(this.messageErreur(err));
        },
      });
  }

  protected annuler(): void {
    this.dialogRef.close(undefined);
  }

  private messageErreur(err: HttpErrorResponse): string {
    if (err.status === 0) return 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.';
    if (err.status === 409) return 'Cette demande a déjà été traitée.';
    const body = err.error as { message?: string } | null;
    return body?.message ?? 'Une erreur est survenue. Veuillez réessayer plus tard.';
  }
}
