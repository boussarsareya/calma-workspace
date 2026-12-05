import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { AdminSidebar } from '../admin-sidebar/admin-sidebar';
import { AdminTopbar } from '../admin-topbar/admin-topbar';

const COLLAPSED_KEY = 'calma.admin.sidebarCollapsed';

/** Mise en page de l'espace gérant : menu latéral + barre supérieure + contenu. */
@Component({
  selector: 'app-admin-shell',
  imports: [AdminSidebar, AdminTopbar],
  templateUrl: './admin-shell.html',
  styleUrl: './admin-shell.scss',
})
export class AdminShell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Menu réduit (ordinateur), mémorisé entre les visites. */
  protected readonly collapsed = signal(this.isBrowser && localStorage.getItem(COLLAPSED_KEY) === '1');
  /** Menu ouvert (mobile / tablette). */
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
