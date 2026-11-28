import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { API_BASE_URL, AuthService, SESSION_STORAGE_KEY } from '../services/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  function setup(withSession: boolean): void {
    localStorage.clear();
    if (withSession) {
      localStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({
          token: 'jwt-123',
          expiresAt: Date.now() + 60_000,
          user: { id: 7, nom: 'Ben Salah', profil: 'ETUDIANT', role: 'INSCRIT' },
        }),
      );
    }
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  }

  afterEach(() => http.verify());

  it('ajoute l\'en-tête Authorization aux appels vers l\'API quand l\'utilisateur est connecté', () => {
    setup(true);

    client.get(`${API_BASE_URL}/auth/me`).subscribe();

    expect(http.expectOne(`${API_BASE_URL}/auth/me`).request.headers.get('Authorization')).toBe('Bearer jwt-123');
  });

  it('n\'ajoute rien quand l\'utilisateur n\'est pas connecté', () => {
    setup(false);

    client.get(`${API_BASE_URL}/auth/me`).subscribe({ error: () => undefined });

    expect(http.expectOne(`${API_BASE_URL}/auth/me`).request.headers.has('Authorization')).toBe(false);
  });

  it('n\'envoie jamais le token à un domaine tiers', () => {
    setup(true);

    client.get('https://exemple.tiers.com/data').subscribe();

    expect(http.expectOne('https://exemple.tiers.com/data').request.headers.has('Authorization')).toBe(false);
  });

  it('un 401 sur une route protégée termine la session et redirige vers /login', () => {
    setup(true);
    const auth = TestBed.inject(AuthService);

    client.get(`${API_BASE_URL}/auth/me`).subscribe({ error: () => undefined });
    http.expectOne(`${API_BASE_URL}/auth/me`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(auth.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login'], expect.anything());
  });

  it('un 403 (rôle insuffisant) redirige vers /acces-refuse sans fermer la session', () => {
    setup(true);
    const auth = TestBed.inject(AuthService);

    client.get(`${API_BASE_URL}/gerant/agents`).subscribe({ error: () => undefined });
    http.expectOne(`${API_BASE_URL}/gerant/agents`).flush({}, { status: 403, statusText: 'Forbidden' });

    expect(navigate).toHaveBeenCalledWith(['/acces-refuse']);
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('un 401 sur /auth/login (mauvais mot de passe) ne redirige pas : l\'erreur reste affichable', () => {
    setup(false);
    let status = 0;

    client.post(`${API_BASE_URL}/auth/login`, {}).subscribe({ error: (e) => (status = e.status) });
    http.expectOne(`${API_BASE_URL}/auth/login`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('un 409 ou une erreur serveur ne déconnecte pas l\'utilisateur', () => {
    setup(true);
    const auth = TestBed.inject(AuthService);

    client.get(`${API_BASE_URL}/something`).subscribe({ error: () => undefined });
    http.expectOne(`${API_BASE_URL}/something`).flush({}, { status: 500, statusText: 'Server Error' });

    expect(auth.isAuthenticated()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
