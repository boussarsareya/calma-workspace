import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { LoginResponse, RegisterRequest } from '../models/auth.models';
import { API_BASE_URL, AuthService, SESSION_STORAGE_KEY } from './auth.service';

const LOGIN_RESPONSE: LoginResponse = {
  token: 'jwt-123',
  tokenType: 'Bearer',
  expiresIn: 3600,
  user: { id: 7, nom: 'Ben Salah', profil: 'DEVELOPPEUR', role: 'INSCRIT' },
};

describe('AuthService', () => {
  let http: HttpTestingController;

  function createService(): AuthService {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(AuthService);
  }

  beforeEach(() => localStorage.clear());
  afterEach(() => http?.verify());

  it('POST la demande d\'inscription sur /auth/register', () => {
    const service = createService();
    const request: RegisterRequest = {
      nom: 'Ben Salah',
      prenom: 'Amine',
      email: 'amine@example.com',
      motDePasse: 'motdepasse123',
      profil: 'DEVELOPPEUR',
    };

    let result: unknown;
    service.register(request).subscribe((r) => (result = r));

    const req = http.expectOne(`${API_BASE_URL}/auth/register`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush({ id: 1, ...request, role: 'INSCRIT', dateCreation: '2026-01-15T10:00:00' });

    expect(result).toMatchObject({ id: 1, role: 'INSCRIT', profil: 'DEVELOPPEUR' });
  });

  it('login : POST /auth/login, stocke le token et expose l\'état de connexion', () => {
    const service = createService();
    expect(service.isAuthenticated()).toBe(false);

    service.login({ email: 'amine@example.com', motDePasse: 'motdepasse123' }).subscribe();
    const req = http.expectOne(`${API_BASE_URL}/auth/login`);
    expect(req.request.method).toBe('POST');
    req.flush(LOGIN_RESPONSE);

    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUser()).toEqual(LOGIN_RESPONSE.user);
    expect(service.getToken()).toBe('jwt-123');
    expect(JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY)!).token).toBe('jwt-123');
  });

  it('login : des identifiants refusés (401) ne créent aucune session', () => {
    const service = createService();

    let status = 0;
    service.login({ email: 'amine@example.com', motDePasse: 'faux' }).subscribe({ error: (e) => (status = e.status) });
    http.expectOne(`${API_BASE_URL}/auth/login`).flush(
      { status: 401, message: 'Email ou mot de passe incorrect' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(status).toBe(401);
    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('logout : révoque le token côté serveur puis vide la session locale', () => {
    const service = createService();
    service.login({ email: 'a@b.c', motDePasse: 'x' }).subscribe();
    http.expectOne(`${API_BASE_URL}/auth/login`).flush(LOGIN_RESPONSE);

    let done = false;
    service.logout().subscribe(() => (done = true));
    const req = http.expectOne(`${API_BASE_URL}/auth/logout`);
    expect(req.request.method).toBe('POST');
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(done).toBe(true);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('logout : la session locale est terminée même si le serveur est injoignable', () => {
    const service = createService();
    service.login({ email: 'a@b.c', motDePasse: 'x' }).subscribe();
    http.expectOne(`${API_BASE_URL}/auth/login`).flush(LOGIN_RESPONSE);

    service.logout().subscribe();
    http.expectOne(`${API_BASE_URL}/auth/logout`).error(new ProgressEvent('error'));

    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('restaure une session valide au démarrage', () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ token: 'jwt-123', expiresAt: Date.now() + 60_000, user: LOGIN_RESPONSE.user }),
    );

    const service = createService();

    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUser()?.nom).toBe('Ben Salah');
  });

  it('ignore une session expirée au démarrage', () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ token: 'jwt-123', expiresAt: Date.now() - 1, user: LOGIN_RESPONSE.user }),
    );

    const service = createService();

    expect(service.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('ignore un contenu de stockage corrompu', () => {
    localStorage.setItem(SESSION_STORAGE_KEY, '{pas du json');

    expect(createService().isAuthenticated()).toBe(false);
  });

  it('expireSession : vide la session et redirige vers /login', () => {
    const service = createService();
    service.login({ email: 'a@b.c', motDePasse: 'x' }).subscribe();
    http.expectOne(`${API_BASE_URL}/auth/login`).flush(LOGIN_RESPONSE);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    service.expireSession();

    expect(service.isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login'], expect.anything());
  });
});
