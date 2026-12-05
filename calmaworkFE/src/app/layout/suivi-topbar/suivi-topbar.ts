import { Component, computed, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { ROLE_LABELS } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';

interface TopNav { label: string; route: string; icon: string; }

const TOP_NAV: readonly TopNav[] = [
  { label: 'Accueil',          route: '/suivi/dashboard',  icon: 'home'           },
  { label: 'Planning',         route: '/suivi/planning',   icon: 'calendar_today' },
  { label: 'Mes réservations', route: '/suivi/occupation', icon: 'event_note'     },
  { label: 'Mon profil',       route: '/suivi/profil',     icon: 'account_circle' },
  { label: 'Suivi',            route: '/suivi/dashboard',  icon: 'verified'       },
];

/** Barre supérieure de l'espace agent de suivi. */
@Component({
  selector: 'app-suivi-topbar',
  imports: [MatIconModule, MatMenuModule, RouterLink, RouterLinkActive],
  templateUrl: './suivi-topbar.html',
  styleUrl: './suivi-topbar.scss',
})
export class SuiviTopbar {
  private readonly auth = inject(AuthService);

  readonly openMenu = output<void>();
  readonly logout   = output<void>();

  protected readonly user      = this.auth.currentUser;
  protected readonly navItems  = TOP_NAV;
  protected readonly notifCount = signal(0);

  protected readonly roleLabel = computed(() => {
    const role = this.user()?.role;
    return role ? ROLE_LABELS[role] : '';
  });

  protected readonly initial = computed(() =>
    ((this.user()?.prenom ?? this.user()?.nom ?? '?').trim().charAt(0)).toUpperCase(),
  );
}
