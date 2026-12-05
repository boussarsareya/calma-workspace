import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MesReservations, Reservation } from '../../models/reservation.models';
import { Salle } from '../../models/salle.models';
import { API_BASE_URL, SESSION_STORAGE_KEY } from '../../services/auth.service';
import { StudentDashboard, activiteParMois, recommander } from './student-dashboard';

const pad = (n: number) => String(n).padStart(2, '0');
function jour(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const salle = (id: number, nom: string, capacite: number, type: Salle['type'] = 'SALLE_REUNION'): Salle => ({
  id, nom, capacite, type, typeLibelle: 'Salle', equipements: [{ id: 1, nom: 'Wi-Fi' }], actif: true, dateCreation: '', photos: [],
});

function resa(id: number, patch: Partial<Reservation>): Reservation {
  return {
    id, userId: 1, salleId: 2, salleNom: 'Salle Atlas', salleType: 'SALLE_REUNION', salleTypeLibelle: 'Salle de réunion',
    date: jour(2), heureDebut: '14:00', heureFin: '16:00', typeReservation: 'GROUPE', nombreParticipants: 5,
    statut: 'CONFIRMEE', statutPaiement: 'EN_ATTENTE', montantTotal: null, createdAt: '', ...patch,
  };
}

const SALLES = [salle(1, 'Box Cèdre', 2, 'SALLE_INDIVIDUELLE'), salle(2, 'Salle Atlas', 8), salle(3, 'Salle Carthage', 20, 'SALLE_FORMATION_GROUPE')];
const MES: MesReservations = {
  aVenir: [resa(10, {}), resa(11, { date: jour(6), salleNom: 'Box Cèdre', typeReservation: 'INDIVIDUELLE', nombreParticipants: 1 })],
  passees: [
    resa(20, { date: jour(-3), heureDebut: '10:00', heureFin: '11:30', statut: 'TERMINEE', statutPaiement: 'PAYE' }),
    resa(21, { date: jour(-5), statut: 'ANNULEE' }),
  ],
};

describe('StudentDashboard', () => {
  let el: HTMLElement;
  let http: HttpTestingController;
  let detect: () => void;

  beforeEach(async () => {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
      token: 'jwt', expiresAt: Date.now() + 60_000,
      user: { id: 1, nom: 'Ben Salah', prenom: 'Eya', profil: 'ETUDIANT', role: 'INSCRIT' },
    }));
    await TestBed.configureTestingModule({
      imports: [StudentDashboard],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(StudentDashboard);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    detect = () => fixture.detectChanges();
    detect();
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  function flushAll(mes: MesReservations = MES, creneauxPleins = false): void {
    http.expectOne(`${API_BASE_URL}/reservations/me`).flush(mes);
    http.expectOne(`${API_BASE_URL}/salles`).flush(SALLES);
    for (const req of http.match((r) => r.url.includes('/creneaux-valides'))) {
      req.flush({ creneaux: creneauxPleins ? [] : [{ heureDebut: '14:30', heuresFin: ['15:00'] }] });
    }
    detect();
  }

  it('accueil personnalisé avec le prénom et le profil', () => {
    flushAll();
    expect(text('hero-title')).toContain('Bonjour Eya');
    expect(el.querySelector('.hero__photo img')?.getAttribute('src')).toBe('images/IMG_2316.JPG');
    expect(el.textContent).toContain('Espace Étudiant');
    expect(text('cta-reserver')).toContain('Réserver une salle');
  });

  it('statistiques calculées depuis les réservations (annulées exclues des heures)', () => {
    flushAll();
    expect(text('stat-a-venir')).toContain('2');
    expect(text('stat-heures')).toContain('5 h 30'); // 2 h + 2 h + 1 h 30
    expect(text('stat-terminees')).toContain('1');
    expect(text('stat-terminees')).toContain('1 annulée');
    expect(text('stat-compte')).toContain('Actif');
    expect(text('stat-compte')).toContain('2 paiements en attente');
  });

  it('prochaine réservation : salle, horaire, participants, statut et lien vers le détail', () => {
    flushAll();
    expect(text('prochaine')).toContain('Salle Atlas');
    expect(text('prochaine')).toContain('14:00 – 16:00');
    expect(text('prochaine')).toContain('5 participants');
    expect(text('prochaine')).toContain('Dans 2 jours');
    expect(text('prochaine-statut')).toContain('Confirmée');
    expect(el.querySelector('[data-testid="voir-details"]')!.getAttribute('href')).toBe('/mes-reservations');
  });

  it('aucune réservation à venir : état vide avec invitation à réserver', () => {
    flushAll({ aVenir: [], passees: [] });
    expect(text('aucune-prochaine')).toContain('Aucune réservation à venir');
  });

  it('salles recommandées par taille, avec la disponibilité du jour', () => {
    flushAll();
    expect(text('reco-focus')).toContain('Salle Focus');
    expect(text('reco-focus')).toContain('Box Cèdre');
    expect(text('reco-collaboration')).toContain('Salle Atlas');
    expect(text('reco-formation')).toContain('Salle Carthage');
    expect(text('dispo-focus')).toContain('Disponible aujourd\'hui dès 14:30');
  });

  it('salle complète aujourd\'hui signalée', () => {
    flushAll(MES, true);
    expect(text('dispo-collaboration')).toContain('Complet aujourd\'hui');
  });
});

describe('recommander', () => {
  it('choisit la plus petite salle de chaque catégorie, sans doublon ; null si aucune ne convient', () => {
    const recos = recommander([salle(1, 'A', 6), salle(2, 'B', 4), salle(3, 'C', 30)]);
    expect(recos.map((r) => r.salle?.nom ?? null)).toEqual([null, 'B', null]);
  });
});

describe('activiteParMois', () => {
  it('6 mois glissants, mois en cours inclus ; annulées exclues ; durées cumulées', () => {
    const now = new Date(2026, 11, 15);
    const points = activiteParMois([
      resa(1, { date: '2026-12-20' }),
      resa(2, { date: '2026-12-02', heureDebut: '09:00', heureFin: '10:30' }),
      resa(3, { date: '2026-10-05', statut: 'ANNULEE' }),
      resa(4, { date: '2026-07-01' }),
      resa(5, { date: '2026-06-30' }), // hors fenêtre
    ], now);
    expect(points).toHaveLength(6);
    expect(points.map((p) => p.reservations)).toEqual([1, 0, 0, 0, 0, 2]);
    expect(points[5]).toEqual(expect.objectContaining({ courant: true, minutes: 210 }));
  });
});
