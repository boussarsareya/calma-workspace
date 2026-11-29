import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { SalleDetail as SalleDetailModel } from '../../models/salle-consultation.models';
import { API_BASE_URL } from '../../services/auth.service';
import { SalleDetail } from './salle-detail';

const SALLE: SalleDetailModel = {
  id: 10, nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion',
  equipements: [{ id: 1, nom: 'Projecteur' }, { id: 2, nom: 'Wi-Fi' }],
  regleReservation: {
    typeSalle: 'SALLE_REUNION', typeLibelle: 'Salle de réunion', heureOuverture: '08:00', heureFermeture: '20:00',
    dureeMaxMinutes: 90, tempsBattementMinutes: 15, parDefaut: true, updatedAt: null,
  },
};

describe('SalleDetail (fiche US07)', () => {
  let fixture: ComponentFixture<SalleDetail>;
  let el: HTMLElement;
  let http: HttpTestingController;

  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();

  async function create(id: string): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [SalleDetail],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id })) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SalleDetail);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  }

  afterEach(() => http?.verify());

  it('affiche capacité, type, équipements et règles de réservation du type', async () => {
    await create('10');
    expect(el.querySelector('app-loading-state')).not.toBeNull();

    http.expectOne(`${API_BASE_URL}/salles/10`).flush(SALLE);
    fixture.detectChanges();

    expect(el.querySelector('h1')?.textContent).toContain('Salle Atlas');
    expect(text('detail-capacite')).toBe('12 personnes');
    expect(text('detail-type')).toBe('Salle de réunion');
    expect(text('detail-equipements')).toContain('Projecteur');
    expect(text('detail-equipements')).toContain('Wi-Fi');
    const regles = text('detail-regles')!;
    expect(regles).toContain('De 08:00 à 20:00');
    expect(regles).toContain('1 h 30 par réservation');
    expect(regles).toContain('15 min entre deux réservations');
    // US08 : accès à la recherche de disponibilités depuis la fiche
    expect(el.querySelector('[data-testid="lien-recherche"]')!.getAttribute('href')).toBe('/salles/recherche');
  });

  it('404 (inexistante ou désactivée) : état « Salle introuvable »', async () => {
    await create('99');
    http.expectOne(`${API_BASE_URL}/salles/99`).flush(null, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(el.querySelector('app-empty-state')?.textContent).toContain('Salle introuvable');
  });

  it('identifiant invalide : « Salle introuvable » sans appel au serveur', async () => {
    await create('abc');
    fixture.detectChanges();

    expect(el.querySelector('app-empty-state')?.textContent).toContain('Salle introuvable');
  });

  it('erreur serveur : alerte puis « Réessayer »', async () => {
    await create('10');
    http.expectOne(`${API_BASE_URL}/salles/10`).flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(text('detail-error')).toContain('Impossible de charger la fiche');
    el.querySelector<HTMLButtonElement>('.detail__retry')!.click();
    http.expectOne(`${API_BASE_URL}/salles/10`).flush(SALLE);
    fixture.detectChanges();
    expect(el.querySelector('h1')?.textContent).toContain('Salle Atlas');
  });
});
