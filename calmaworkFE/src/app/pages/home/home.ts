import { Component, DestroyRef, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

import { PROFIL_OPTIONS, ROLE_LABELS } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';
import { PageHero } from '../../shared/page-hero/page-hero';

/**
 * Page protégée (authGuard) : première page visible après la connexion, au design de l'espace gérant
 * (bandeau, carte du compte, accès rapides aux salles).
 */
@Component({
  selector: 'app-home',
  imports: [MatIconModule, RouterLink, PageHero],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  host: { class: 'theme-light cw-page' },
})
export class Home {
  private readonly authService = inject(AuthService);

  protected readonly user = this.authService.currentUser;

  protected readonly profilLabel = computed(() => {
    const profil = this.user()?.profil;
    return PROFIL_OPTIONS.find((p) => p.value === profil)?.label ?? '';
  });

  protected readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? ROLE_LABELS[role] : '';
  });

  constructor() {
    // Le gérant a son propre tableau de bord
    if (this.user()?.role === 'GERANT') {
      void inject(Router).navigate(['/gerant/dashboard'], { replaceUrl: true });
      return;
    }
    // Vérifie que le token est toujours accepté par le serveur (non révoqué, non expiré).
    // En cas de 401, l'intercepteur ramène l'utilisateur sur /login.
    this.authService
      .me()
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe({ error: () => undefined });
  }
}
