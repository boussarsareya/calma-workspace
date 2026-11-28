import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { SESSION_STORAGE_KEY } from '../services/auth.service';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  function run(url: string): boolean | UrlTree {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    return TestBed.runInInjectionContext(
      () => authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    ) as boolean | UrlTree;
  }

  beforeEach(() => localStorage.clear());

  it('refuse l\'accès sans session et redirige vers /login en mémorisant la page demandée', () => {
    const result = run('/accueil');

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Faccueil');
  });

  it('autorise l\'accès avec une session valide', () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        token: 'jwt-123',
        expiresAt: Date.now() + 60_000,
        user: { id: 7, nom: 'Ben Salah', profil: 'ETUDIANT', role: 'INSCRIT' },
      }),
    );

    expect(run('/accueil')).toBe(true);
  });

  it('refuse l\'accès avec une session expirée', () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        token: 'jwt-123',
        expiresAt: Date.now() - 1000,
        user: { id: 7, nom: 'Ben Salah', profil: 'ETUDIANT', role: 'INSCRIT' },
      }),
    );

    expect(run('/accueil')).toBeInstanceOf(UrlTree);
  });
});
