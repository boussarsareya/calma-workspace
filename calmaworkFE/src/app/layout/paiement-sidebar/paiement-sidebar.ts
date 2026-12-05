import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Logo } from '../../shared/logo/logo';
import { PAIEMENT_NAV } from '../paiement-shell/paiement-nav';

@Component({
  selector: 'app-paiement-sidebar',
  imports: [MatIconModule, MatTooltipModule, RouterLink, RouterLinkActive, Logo],
  templateUrl: './paiement-sidebar.html',
  styleUrl:    './paiement-sidebar.scss',
  host: {
    '[class.is-collapsed]': 'collapsed()',
    '[class.is-open]':      'mobileOpen()',
  },
})
export class PaiementSidebar {
  readonly collapsed    = input(false);
  readonly mobileOpen   = input(false);
  readonly toggleCollapse = output<void>();
  readonly closeMobile    = output<void>();
  readonly logout         = output<void>();

  protected readonly items = PAIEMENT_NAV;
}
