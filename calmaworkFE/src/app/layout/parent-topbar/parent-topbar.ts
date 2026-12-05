import { Component, computed, inject, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-parent-topbar',
  imports: [MatIconModule, MatMenuModule, RouterLink, RouterLinkActive],
  templateUrl: './parent-topbar.html',
  styleUrl: './parent-topbar.scss',
})
export class ParentTopbar {
  private readonly auth = inject(AuthService);

  readonly openMenu = output<void>();
  readonly logout   = output<void>();

  protected readonly user = this.auth.currentUser;

  protected readonly initials = computed(() => {
    const p = this.user()?.prenom ?? '';
    const n = this.user()?.nom    ?? '';
    return ((p.charAt(0)) + (n.charAt(0))).toUpperCase() || '?';
  });
}
