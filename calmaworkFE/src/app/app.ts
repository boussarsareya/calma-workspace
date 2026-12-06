import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, skip } from 'rxjs';

import { Navbar } from './components/navbar/navbar';
import { AdminShell } from './layout/admin-shell/admin-shell';
import { InscritShell } from './layout/inscrit-shell/inscrit-shell';
import { ParentShell } from './layout/parent-shell/parent-shell';
import { PaiementShell } from './layout/paiement-shell/paiement-shell';
import { SuiviShell } from './layout/suivi-shell/suivi-shell';
import { Footer } from './shared/footer/footer';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, AdminShell, SuiviShell, PaiementShell, InscritShell, ParentShell, Navbar, Footer],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  /** Pages publiques (data.publicLayout) : elles fournissent leur propre en-tête et pied de page. */
  protected readonly publicLayout = signal(false);
  /** Espace gérant (data.adminLayout) : menu latéral et barre supérieure dédiés. */
  protected readonly adminLayout = signal(false);
  /** Espace agent de suivi (data.suiviLayout) : menu latéral et barre supérieure dédiés. */
  protected readonly suiviLayout = signal(false);
  /** Espace agent de paiement (data.paiementLayout) : sidebar + topbar dédiés. */
  protected readonly paiementLayout = signal(false);
  /** Espace personnel des inscrits : sidebar adaptée au profil. */
  protected readonly inscritLayout = signal(false);
  /** Espace parent (data.parentLayout) : sidebar + topbar dédiés. */
  protected readonly parentLayout = signal(false);

  constructor() {
    const router = inject(Router);
    const auth = inject(AuthService);
    router.events
      .pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => {
        const root = router.routerState.snapshot.root;
        this.publicLayout.set(hasData(root, 'publicLayout'));
        this.adminLayout.set(hasData(root, 'adminLayout'));
        this.suiviLayout.set(hasData(root, 'suiviLayout'));
        this.paiementLayout.set(hasData(root, 'paiementLayout'));
        this.parentLayout.set(hasData(root, 'parentLayout'));
        this.inscritLayout.set(hasData(root, 'profileLayout') && auth.currentUser()?.role === 'INSCRIT');
      });

    // Accessibilité : après un changement de page, le focus revient sur le contenu principal
    // (les lecteurs d'écran lisent la nouvelle page, le clavier repart du haut du contenu).
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      const document = inject(DOCUMENT);
      inject(Router)
        .events.pipe(
          filter((event) => event instanceof NavigationEnd),
          skip(1), // pas au premier chargement
          takeUntilDestroyed(inject(DestroyRef)),
        )
        .subscribe(() => document.getElementById('main-content')?.focus({ preventScroll: true }));
    }
  }
}

function hasData(route: ActivatedRouteSnapshot, key: string): boolean {
  let current: ActivatedRouteSnapshot | null = route;
  while (current) {
    if (current.data[key] === true) {
      return true;
    }
    current = current.firstChild;
  }
  return false;
}
