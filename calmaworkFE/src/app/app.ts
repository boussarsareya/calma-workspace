import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, DestroyRef, PLATFORM_ID, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, skip } from 'rxjs';

import { Navbar } from './components/navbar/navbar';
import { Footer } from './shared/footer/footer';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, Footer],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  /** Pages publiques (data.publicLayout) : elles fournissent leur propre en-tête et pied de page. */
  protected readonly publicLayout = signal(false);

  constructor() {
    const router = inject(Router);
    router.events
      .pipe(filter((event) => event instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.publicLayout.set(hasPublicLayout(router.routerState.snapshot.root)));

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

function hasPublicLayout(route: ActivatedRouteSnapshot): boolean {
  let current: ActivatedRouteSnapshot | null = route;
  while (current) {
    if (current.data['publicLayout'] === true) {
      return true;
    }
    current = current.firstChild;
  }
  return false;
}
