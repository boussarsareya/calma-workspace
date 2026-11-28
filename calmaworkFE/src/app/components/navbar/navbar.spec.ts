import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { API_BASE_URL, SESSION_STORAGE_KEY } from '../../services/auth.service';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let fixture: ComponentFixture<Navbar>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const logoutButton = () => el.querySelector<HTMLButtonElement>('[data-testid="logout-button"]');

  async function create(withSession: boolean, role = 'INSCRIT'): Promise<void> {
    localStorage.clear();
    if (withSession) {
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          token: 'jwt-123',
          expiresAt: Date.now() + 60_000,
          user: { id: 7, nom: 'Ben Salah', profil: 'ETUDIANT', role },
        }),
      );
    }
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Navbar);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('le bouton de déconnexion est masqué quand l\'utilisateur n\'est pas connecté', async () => {
    await create(false);

    expect(logoutButton()).toBeNull();
    expect(el.textContent).toContain('Connexion');
  });

  it('le bouton de déconnexion et le nom sont affichés quand l\'utilisateur est connecté', async () => {
    await create(true);

    expect(logoutButton()).not.toBeNull();
    expect(el.querySelector('[data-testid="user-name"]')?.textContent).toContain('Ben Salah');
  });

  it.each([
    ['GERANT', true],
    ['INSCRIT', false],
    ['AGENT_SUIVI', false],
    ['AGENT_PAIEMENT', false],
  ])('rôle %s : lien « Gestion des agents » visible = %s', async (role, visible) => {
    await create(true, role);

    expect(el.textContent?.includes('Gestion des agents')).toBe(visible);
    expect(el.querySelector('a[href="/gerant/salles"]') !== null).toBe(visible);
    expect(el.textContent).toContain('Accueil');
  });

  it('un clic sur Se déconnecter appelle le serveur puis masque le bouton', async () => {
    await create(true);

    logoutButton()!.click();
    http.expectOne(`${API_BASE_URL}/auth/logout`).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(logoutButton()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    http.verify();
  });
});
