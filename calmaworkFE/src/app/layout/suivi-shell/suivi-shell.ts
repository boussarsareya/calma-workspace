import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { SuiviSidebar } from '../suivi-sidebar/suivi-sidebar';
import { SuiviTopbar } from '../suivi-topbar/suivi-topbar';

const COLLAPSED_KEY = 'calma.suivi.sidebarCollapsed';

/** Mise en page de l'espace agent de suivi : menu latéral + barre supérieure + contenu. */
@Component({
  selector: 'app-suivi-shell',
  imports: [SuiviSidebar, SuiviTopbar],
  templateUrl: './suivi-shell.html',
  styleUrl: './suivi-shell.scss',
})
export class SuiviShell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly collapsed = signal(this.isBrowser && localStorage.getItem(COLLAPSED_KEY) === '1');
  protected readonly mobileOpen = signal(false);
  protected readonly year = new Date().getFullYear();

  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.mobileOpen.set(false));
  }

  protected toggleCollapse(): void {
    this.collapsed.update((c) => !c);
    if (this.isBrowser) {
      localStorage.setItem(COLLAPSED_KEY, this.collapsed() ? '1' : '0');
    }
  }

  protected logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigate(['/login']));
  }
}
