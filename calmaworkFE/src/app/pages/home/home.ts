import { Component, DestroyRef, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';

import { PROFIL_OPTIONS, Profil, ROLE_LABELS } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';
import { StudentDashboard } from '../student-dashboard/student-dashboard';
import { AgentSuiviDashboard } from '../agent-suivi/agent-suivi-dashboard';
import { AgentPaiementDashboard } from '../agent-paiement/agent-paiement-dashboard/agent-paiement-dashboard';
import { DeveloperDashboard } from '../profile-dashboards/developer-dashboard';
import { EntrepreneurDashboard } from '../profile-dashboards/entrepreneur-dashboard';
import { SecondaryDashboard } from '../profile-dashboards/secondary-dashboard';

/** Page protégée (authGuard) : première page après la connexion. Tableau de bord pour un inscrit, compte pour un agent. */
@Component({
  selector: 'app-home',
  imports: [
    MatIconModule,
    StudentDashboard,
    SecondaryDashboard,
    DeveloperDashboard,
    EntrepreneurDashboard,
    AgentSuiviDashboard,
    AgentPaiementDashboard,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly authService = inject(AuthService);

  protected readonly user = this.authService.currentUser;
  protected readonly dashboardProfile = computed(() => resolveDashboardProfile(this.user()?.profil));

  protected readonly profilLabel = computed(() => {
    const profil = this.user()?.profil;
    return PROFIL_OPTIONS.find((p) => p.value === profil)?.label ?? '';
  });

  protected readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? ROLE_LABELS[role] : '';
  });

  constructor() {
    // Vérifie que le token est toujours accepté par le serveur (non révoqué, non expiré).
    // En cas de 401, l'intercepteur ramène l'utilisateur sur /login.
    this.authService
      .me()
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe({ error: () => undefined });
  }
}

export function resolveDashboardProfile(profile: Profil | undefined): Profil {
  return profile ?? 'ETUDIANT';
}
