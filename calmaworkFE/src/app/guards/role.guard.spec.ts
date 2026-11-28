import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { Role } from '../models/auth.models';
import { SESSION_STORAGE_KEY } from '../services/auth.service';
import { roleGuard } from './role.guard';

describe('roleGuard', () => {
  function storeSession(role: Role): void {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({
        token: 'jwt-123',
        expiresAt: Date.now() + 60_000,
        user: { id: 7, nom: 'Ben Salah', role },
      }),
    );
  }

  function run(allowedRoles: Role[] | undefined, url = '/gerant/agents'): boolean | UrlTree {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const route = { data: allowedRoles ? { roles: allowedRoles } : {} } as unknown as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() => roleGuard(route, { url } as RouterStateSnapshot)) as boolean | UrlTree;
  }

  const serialize = (tree: boolean | UrlTree) => TestBed.inject(Router).serializeUrl(tree as UrlTree);

  beforeEach(() => localStorage.clear());

  it('non connecté : redirige vers /login en mémorisant la page demandée', () => {
    expect(serialize(run(['GERANT']))).toBe('/login?returnUrl=%2Fgerant%2Fagents');
  });

  it('autorise un rôle présent dans data.roles', () => {
    storeSession('GERANT');
    expect(run(['GERANT'])).toBe(true);
  });

  it('plusieurs rôles autorisés : chacun passe', () => {
    storeSession('AGENT_PAIEMENT');
    expect(run(['AGENT_SUIVI', 'AGENT_PAIEMENT'])).toBe(true);
  });

  it.each<Role>(['INSCRIT', 'AGENT_SUIVI', 'AGENT_PAIEMENT'])(
    '%s sur une route réservée au gérant : redirigé vers /acces-refuse',
    (role) => {
      storeSession(role);
      expect(serialize(run(['GERANT']))).toBe('/acces-refuse');
    },
  );

  it('route sans data.roles : refusée par défaut (jamais ouverte par oubli)', () => {
    storeSession('GERANT');
    expect(serialize(run(undefined))).toBe('/acces-refuse');
  });
});
