import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { Dashboard } from '../../models/dashboard.models';
import { API_BASE_URL } from '../../services/auth.service';
import { GerantDashboard } from './gerant-dashboard';

const URL = `${API_BASE_URL}/gerant/dashboard`;

function dashboard(overrides: Partial<Dashboard> = {}): Dashboard {
  return {
    agents: { total: 12, actifs: 10 },
    salles: { total: 8, actifs: 7 },
    reservations: { total: 40, ceMois: 28, moisPrecedent: 25, enAttente: null },
    occupation: { sallesActives: 7, sallesOccupees: 5, sallesDisponibles: 2, taux: 71 },
    evolution: {
      periode: '7J',
      granularite: 'JOUR',
      points: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((l, i) => ({
        debut: `2026-11-${20 + i}`, libelle: l, reservations: [9, 12, 15, 10, 14, 20, 15][i],
      })),
    },
    activites: [
      { type: 'SALLE', message: 'Salle ajoutée : Harmonie', date: new Date().toISOString() },
      { type: 'AGENT', message: 'Nouvel agent ajouté : Marie Dupont', date: new Date(Date.now() - 3600_000).toISOString() },
    ],
    ...overrides,
  };
}

describe('GerantDashboard', () => {
  let fixture: ComponentFixture<GerantDashboard>;
  let el: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GerantDashboard],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(GerantDashboard);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  function flush(d: Dashboard = dashboard(), periode = '7J'): void {
    http.expectOne((r) => r.url === URL && r.params.get('periode') === periode).flush(d);
    fixture.detectChanges();
  }

  it('affiche les compteurs réels de l\'API (agents, salles, réservations du mois)', () => {
    flush();
    const stats = el.querySelectorAll('app-stat-card');
    expect(stats).toHaveLength(4);
    expect(stats[0].textContent).toContain('Agents : 12');
    expect(stats[0].textContent).toContain('10 actifs');
    expect(stats[1].textContent).toContain('Salles : 8');
    expect(stats[2].textContent).toContain('Réservations ce mois : 28');
    expect(stats[2].textContent).toContain('+3');
  });

  it('« En attente » n\'invente pas de chiffre quand la donnée n\'existe pas', () => {
    flush();
    const pending = el.querySelectorAll('app-stat-card')[3];
    expect(pending.textContent).toContain('non disponible');
    expect(pending.textContent).toContain('—');
  });

  it('affiche le taux d\'occupation, les salles disponibles et les dernières activités', () => {
    flush();
    expect(el.querySelector('app-occupation-ring')?.textContent).toContain('71%');
    expect(el.querySelector('app-occupation-ring')?.textContent).toContain('2 salles disponibles');
    expect(el.querySelectorAll('.feed__item')).toHaveLength(2);
    expect(el.textContent).toContain('Nouvel agent ajouté : Marie Dupont');
  });

  it('le filtre de période recharge les données (30 jours)', () => {
    flush();
    const btn = Array.from(el.querySelectorAll<HTMLButtonElement>('.segmented button')).find((b) => b.textContent?.includes('30 jours'))!;
    btn.click();
    fixture.detectChanges();
    flush(dashboard(), '30J');
    expect(btn.getAttribute('aria-pressed')).toBe('true');
  });

  it('les actions rapides mènent aux pages existantes', () => {
    flush();
    const hrefs = Array.from(el.querySelectorAll('.action')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/gerant/agents', '/gerant/salles', '/gerant/reservations', '/gerant/regles']);
  });

  it('erreur serveur : message et bouton Réessayer', () => {
    http.expectOne((r) => r.url === URL).flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="dashboard-error"]')).not.toBeNull();
    (el.querySelector('.retry') as HTMLButtonElement).click();
    flush();
    expect(el.querySelectorAll('app-stat-card')).toHaveLength(4);
  });
});
