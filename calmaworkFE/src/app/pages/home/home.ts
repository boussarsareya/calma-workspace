import { Component, DestroyRef, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';

import { PROFIL_OPTIONS, ROLE_LABELS } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';

/** Page protégée (authGuard) : première page visible après la connexion. */
@Component({
  selector: 'app-home',
  imports: [MatIconModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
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
    // Vérifie que le token est toujours accepté par le serveur (non révoqué, non expiré).
    // En cas de 401, l'intercepteur ramène l'utilisateur sur /login.
    this.authService
      .me()
      .pipe(takeUntilDestroyed(inject(DestroyRef)))
      .subscribe({ error: () => undefined });
  }
}
