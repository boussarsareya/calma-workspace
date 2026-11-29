import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { UserSummary } from '../../models/auth.models';
import { AuthService } from '../../services/auth.service';
import { Home } from './home';

describe('Home (accueil, design de l’espace gérant)', () => {
  const me = vi.fn(() => of({} as UserSummary));

  async function create(user: UserSummary) {
    me.mockClear();
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), { provide: AuthService, useValue: { currentUser: signal(user), me } }],
    }).compileComponents();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Home);
    fixture.detectChanges();
    return { el: fixture.nativeElement as HTMLElement, navigate };
  }

  it('inscrit : bandeau de bienvenue, compte (profil, rôle) et accès rapides vers les salles', async () => {
    const { el, navigate } = await create({ id: 1, nom: 'nour', profil: 'ETUDIANT', role: 'INSCRIT' });

    expect(el.classList).toContain('theme-light');
    expect(el.querySelector('h1')!.textContent).toContain('Bienvenue, nour !');
    expect(el.querySelector('[data-testid="profil"]')!.textContent).toContain('Étudiant');
    expect(el.querySelector('[data-testid="role"]')!.textContent).toContain('Inscrit');
    const liens = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(liens).toContain('/salles/recherche');
    expect(liens).toContain('/salles');
    expect(me).toHaveBeenCalledOnce();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('gérant : redirigé vers son tableau de bord', async () => {
    const { navigate } = await create({ id: 2, nom: 'Gérant', profil: null as never, role: 'GERANT' });

    expect(navigate).toHaveBeenCalledWith(['/gerant/dashboard'], { replaceUrl: true });
    expect(me).not.toHaveBeenCalled();
  });
});
