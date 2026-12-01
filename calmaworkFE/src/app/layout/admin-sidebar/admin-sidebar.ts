import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Logo } from '../../shared/logo/logo';
import { ADMIN_NAV } from '../admin-shell/admin-nav';

/** Menu latéral de l'espace gérant : réductible sur ordinateur, coulissant sur mobile. */
@Component({
  selector: 'app-admin-sidebar',
  imports: [MatIconModule, MatTooltipModule, RouterLink, RouterLinkActive, Logo],
  templateUrl: './admin-sidebar.html',
  styleUrl: './admin-sidebar.scss',
  host: {
    '[class.is-collapsed]': 'collapsed()',
    '[class.is-open]': 'mobileOpen()',
  },
})
export class AdminSidebar {
  readonly collapsed = input(false);
  readonly mobileOpen = input(false);

  readonly toggleCollapse = output<void>();
  readonly closeMobile = output<void>();
  readonly logout = output<void>();

  protected readonly items = ADMIN_NAV;
}
