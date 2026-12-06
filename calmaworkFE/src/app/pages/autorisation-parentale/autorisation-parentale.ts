import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import {
  AutorisationInfo,
  DecisionAutorisationRequest,
  STATUT_AUTORISATION_LABELS,
  estDecisionFinale,
} from '../../models/autorisation.models';
import { AuthService } from '../../services/auth.service';
import { AutorisationService } from '../../services/autorisation.service';

type Ecran = 'chargement' | 'erreur' | 'info' | 'confirmer-action' | 'resultat';

/**
 * US2 — Page publique de décision parentale. Accessible sans compte via un lien e-mail.
 * URL : /autorisation/:token?action=APPROUVEE|REFUSEE
 */
@Component({
  selector: 'app-autorisation-parentale',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './autorisation-parentale.html',
  styleUrl: './autorisation-parentale.scss',
})
export class AutorisationParentalePage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly autorisationService = inject(AutorisationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly ecran = signal<Ecran>('chargement');
  protected readonly info = signal<AutorisationInfo | null>(null);
  protected readonly erreurChargement = signal<string | null>(null);
  protected readonly actionChoisie = signal<'APPROUVEE' | 'REFUSEE' | null>(null);
  protected readonly submitting = signal(false);
  protected readonly erreurDecision = signal<string | null>(null);

  protected readonly statutLabels = STATUT_AUTORISATION_LABELS;
  protected readonly estDecisionFinale = estDecisionFinale;

  protected readonly form = this.fb.group({
    commentaire: this.fb.control(''),
  });

  protected readonly token = this.route.snapshot.paramMap.get('token') ?? '';
  protected readonly actionParam = (this.route.snapshot.queryParamMap.get('action') ?? '') as
    | 'APPROUVEE'
    | 'REFUSEE'
    | '';

  protected readonly dateFormatee = computed(() => {
    const date = this.info()?.date;
    if (!date) return '';
    const [y, m, d] = date.split('-').map(Number);
    const label = new Date(y, m - 1, d).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
  });

  protected readonly expirationFormatee = computed(() => {
    const exp = this.info()?.tokenExpiration;
    if (!exp) return '';
    return new Date(exp).toLocaleString('fr-FR', {
      day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  });

  constructor() {
    // Un parent déjà connecté retrouve la demande dans son profil parental
    if (this.auth.currentUser()?.role === 'PARENT') {
      void this.router.navigate(['/parent/autorisations']);
      return;
    }
    if (!this.token) {
      this.erreurChargement.set('Lien invalide : jeton manquant.');
      this.ecran.set('erreur');
      return;
    }
    this.charger();
  }

  protected charger(): void {
    this.ecran.set('chargement');
    this.erreurChargement.set(null);
    this.autorisationService
      .getParToken(this.token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.info.set(data);
          if (data.estExpiree) {
            this.ecran.set('resultat');
          } else if (estDecisionFinale(data.statut)) {
            this.ecran.set('resultat');
          } else if (this.actionParam === 'APPROUVEE' || this.actionParam === 'REFUSEE') {
            this.actionChoisie.set(this.actionParam);
            this.ecran.set('confirmer-action');
          } else {
            this.ecran.set('info');
          }
        },
        error: (err: HttpErrorResponse) => {
          this.erreurChargement.set(this.messageErreur(err));
          this.ecran.set('erreur');
        },
      });
  }

  protected choisirAction(action: 'APPROUVEE' | 'REFUSEE'): void {
    this.actionChoisie.set(action);
    this.form.reset();
    this.ecran.set('confirmer-action');
  }

  protected retournerInfo(): void {
    this.ecran.set('info');
    this.actionChoisie.set(null);
    this.erreurDecision.set(null);
  }

  protected soumettre(): void {
    if (this.submitting()) return;
    const action = this.actionChoisie();
    if (!action) return;

    this.submitting.set(true);
    this.erreurDecision.set(null);

    const request: DecisionAutorisationRequest = {
      decision: action,
      commentaire: this.form.value.commentaire || undefined,
    };

    this.autorisationService
      .prendreDecision(this.token, request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.submitting.set(false);
          this.info.set(updated);
          this.ecran.set('resultat');
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          if (err.status === 409 || err.status === 410) {
            // Déjà traité ou expiré : recharger pour afficher l'état actuel
            this.charger();
          } else {
            this.erreurDecision.set(this.messageErreur(err));
          }
        },
      });
  }

  private messageErreur(err: HttpErrorResponse): string {
    if (err.status === 0) return 'Impossible de joindre le serveur. Vérifiez votre connexion.';
    if (err.status === 404) return 'Ce lien d\'autorisation est introuvable ou invalide.';
    if (err.status === 410) return 'Ce lien d\'autorisation a expiré.';
    if (err.status === 409) return 'Cette demande a déjà été traitée.';
    const body = err.error as { message?: string } | null;
    return body?.message ?? 'Une erreur est survenue. Veuillez réessayer.';
  }
}
