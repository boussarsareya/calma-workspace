import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Logo } from '../../shared/logo/logo';
import { SUIVI_NAV } from '../suivi-shell/suivi-nav';

/** Menu latéral de l'espace agent de suivi. */
@Component({
  selector: 'app-suivi-sidebar',
  imports: [MatIconModule, MatTooltipModule, RouterLink, RouterLinkActive, Logo],
  templateUrl: './suivi-sidebar.html',
  styleUrl: './suivi-sidebar.scss',
  host: {
    '[class.is-collapsed]': 'collapsed()',
    '[class.is-open]': 'mobileOpen()',
  },
})
export class SuiviSidebar {
  readonly collapsed = input(false);
  readonly mobileOpen = input(false);

  readonly toggleCollapse = output<void>();
  readonly closeMobile = output<void>();
  readonly logout = output<void>();

  protected readonly items = SUIVI_NAV;
}
