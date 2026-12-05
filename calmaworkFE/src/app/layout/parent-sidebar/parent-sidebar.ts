import { Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { Logo } from '../../shared/logo/logo';
import { PARENT_NAV } from '../parent-shell/parent-nav';

@Component({
  selector: 'app-parent-sidebar',
  imports: [MatIconModule, MatTooltipModule, RouterLink, RouterLinkActive, Logo],
  templateUrl: './parent-sidebar.html',
  styleUrl: './parent-sidebar.scss',
  host: {
    '[class.is-collapsed]': 'collapsed()',
    '[class.is-open]':      'mobileOpen()',
  },
})
export class ParentSidebar {
  readonly collapsed      = input(false);
  readonly mobileOpen     = input(false);
  readonly toggleCollapse = output<void>();
  readonly closeMobile    = output<void>();
  readonly logout         = output<void>();

  protected readonly items = PARENT_NAV;
}
