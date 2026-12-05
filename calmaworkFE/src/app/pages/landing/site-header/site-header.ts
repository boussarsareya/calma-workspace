import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../../services/auth.service';
import { Logo } from '../../../shared/logo/logo';
import { SITE_LINKS } from '../landing.data';

/** En-tête du site public : logo, ancres de la page, recherche de salle, connexion / inscription. Menu repliable sur mobile. */
@Component({
  selector: 'app-site-header',
  imports: [FormsModule, MatIconModule, RouterLink, Logo],
  templateUrl: './site-header.html',
  styleUrl: './site-header.scss',
  host: {
    '[class.is-scrolled]': 'scrolled()',
    '(window:scroll)': 'onScroll()',
    '(document:keydown.escape)': 'menuOpen.set(false)',
  },
})
export class SiteHeader {
  protected readonly isAuthenticated = inject(AuthService).isAuthenticated;
  protected readonly links = SITE_LINKS;

  /** Recherche saisie : la page filtre les salles et fait défiler jusqu'à la section. */
  readonly search = output<string>();

  protected readonly query = signal('');
  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);

  protected onScroll(): void {
    this.scrolled.set(window.scrollY > 8);
  }

  protected submitSearch(event: Event): void {
    event.preventDefault();
    this.search.emit(this.query().trim());
    this.menuOpen.set(false);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }
}
