import { Component, computed, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { ROLE_LABELS } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';

interface TopNav { label: string; route: string; }

const TOP_NAV: readonly TopNav[] = [
  { label: 'Accueil',          route: '/accueil'              },
  { label: 'Planning',         route: '/planning'             },
  { label: 'Mes réservations', route: '/paiement/reservations'},
  { label: 'Mon profil',       route: '/paiement/profil'      },
  { label: 'Suivi',            route: '/suivi/dashboard'      },
  { label: 'Paiements',        route: '/paiement/dashboard'   },
];

@Component({
  selector: 'app-paiement-topbar',
  imports: [MatIconModule, MatMenuModule, RouterLink, RouterLinkActive],
  templateUrl: './paiement-topbar.html',
  styleUrl:    './paiement-topbar.scss',
})
export class PaiementTopbar {
  private readonly auth = inject(AuthService);

  readonly openMenu = output<void>();
  readonly logout   = output<void>();

  protected readonly user       = this.auth.currentUser;
  protected readonly navItems   = TOP_NAV;
  protected readonly notifCount = signal(2);

  protected readonly roleLabel = computed(() => {
    const r = this.user()?.role;
    if (r === 'AGENT_PAIEMENT') return 'Gérant de paiement';
    return r ? ROLE_LABELS[r] : '';
  });

  protected readonly initials = computed(() => {
    const p = this.user()?.prenom ?? '';
    const n = this.user()?.nom    ?? '';
    return ((p.charAt(0)) + (n.charAt(0))).toUpperCase() || '?';
  });
}
