import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { API_BASE_URL, SESSION_STORAGE_KEY } from '../../services/auth.service';
import { Navbar, buildNotifications } from './navbar';
import { Reservation } from '../../models/reservation.models';

describe('Navbar', () => {
  let fixture: ComponentFixture<Navbar>;
  let el: HTMLElement;
  let http: HttpTestingController;

  // Le bouton de déconnexion est dans le menu du compte (rendu dans l'overlay une fois ouvert)
  const accountButton = () => el.querySelector<HTMLButtonElement>('[data-testid="account-button"]');
  const logoutButton = () => document.querySelector<HTMLButtonElement>('[data-testid="logout-button"]');
  const openAccountMenu = () => {
    accountButton()!.click();
    fixture.detectChanges();
  };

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
    if (withSession && role === 'INSCRIT') {
      http.expectOne(`${API_BASE_URL}/notifications/me/unread-count`).flush(0);
    }
  }

  it('le bouton de déconnexion est masqué quand l\'utilisateur n\'est pas connecté', async () => {
    await create(false);

    expect(accountButton()).toBeNull();
    expect(el.textContent).toContain('Connexion');
  });

  it('le bouton de déconnexion et le nom sont affichés quand l\'utilisateur est connecté', async () => {
    await create(true);

    openAccountMenu();
    expect(logoutButton()).not.toBeNull();
    expect(el.querySelector('[data-testid="user-name"]')?.textContent).toContain('Ben Salah');
  });

  it.each([
    ['GERANT', true],
    ['INSCRIT', false],
    ['AGENT_SUIVI', false],
    ['AGENT_PAIEMENT', false],
  ])('rôle %s : lien « Espace gérant » visible = %s', async (role, visible) => {
    await create(true, role);

    expect(el.textContent?.includes('Espace gérant')).toBe(visible);
    expect(el.querySelector('a[href="/gerant/dashboard"]') !== null).toBe(visible);
    expect(el.textContent).toContain('Accueil');
  });

  it('un clic sur Se déconnecter appelle le serveur puis masque le bouton', async () => {
    await create(true);

    openAccountMenu();
    logoutButton()!.click();
    http.expectOne(`${API_BASE_URL}/auth/logout`).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(accountButton()).toBeNull();
    expect(localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
    http.verify();
  });
});

describe('buildNotifications', () => {
  const r = (patch: Partial<Reservation>): Reservation => ({
    id: 1, userId: 1, salleId: 1, salleNom: 'Salle Atlas', salleType: 'SALLE_REUNION', salleTypeLibelle: '',
    date: '2026-12-02', heureDebut: '10:00', heureFin: '11:00', typeReservation: 'INDIVIDUELLE', nombreParticipants: 1,
    statut: 'CONFIRMEE', statutPaiement: 'PAYE', montantTotal: null, createdAt: '', ...patch,
  });

  it('rappel si le début est à moins de 48 h, et paiement en attente', () => {
    const now = new Date(2026, 11, 1, 9, 0).getTime();
    const notifs = buildNotifications([
      r({ id: 1 }),
      r({ id: 2, date: '2026-12-10', statutPaiement: 'EN_ATTENTE', salleNom: 'Box Cèdre' }),
    ], now);
    expect(notifs.map((n) => n.message)).toEqual(['Salle Atlas demain à 10:00', 'Paiement en attente · Box Cèdre']);
  });
});

describe('Navbar (inscrit)', () => {
  it('affiche le prénom, l\'avatar et le profil ; la cloche ne charge rien avant ouverture', async () => {
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ token: 'jwt', expiresAt: Date.now() + 60_000, user: { id: 1, nom: 'Ben Salah', prenom: 'Eya', profil: 'ETUDIANT', role: 'INSCRIT' } }),
    );
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="user-name"]')?.textContent).toContain('Eya');
    expect(el.querySelector('.avatar')?.textContent).toContain('EB');
    expect(el.textContent).toContain('Étudiant');
    expect(el.querySelector('[data-testid="notifications-button"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="search-button"]')!.getAttribute('href')).toBe('/reserver');
    for (const label of ['Accueil', 'Salles', 'Mes réservations', 'Mon profil']) {
      expect(el.textContent).toContain(label);
    }
    TestBed.inject(HttpTestingController).expectNone(`${API_BASE_URL}/reservations/me`);
    localStorage.clear();
  });
});
