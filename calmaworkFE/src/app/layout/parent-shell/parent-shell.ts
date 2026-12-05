import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { ParentSidebar } from '../parent-sidebar/parent-sidebar';
import { ParentTopbar } from '../parent-topbar/parent-topbar';

const COLLAPSED_KEY = 'calma.parent.sidebarCollapsed';

@Component({
  selector: 'app-parent-shell',
  imports: [ParentSidebar, ParentTopbar],
  templateUrl: './parent-shell.html',
  styleUrl: './parent-shell.scss',
})
export class ParentShell {
  private readonly auth      = inject(AuthService);
  private readonly router    = inject(Router);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  protected readonly collapsed  = signal(this.isBrowser && localStorage.getItem(COLLAPSED_KEY) === '1');
  protected readonly mobileOpen = signal(false);
  protected readonly year       = new Date().getFullYear();

  constructor() {
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.mobileOpen.set(false));
  }

  protected toggleCollapse(): void {
    this.collapsed.update((c) => !c);
    if (this.isBrowser) localStorage.setItem(COLLAPSED_KEY, this.collapsed() ? '1' : '0');
  }

  protected logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigate(['/login']));
  }
}
