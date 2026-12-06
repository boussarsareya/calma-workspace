import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MesReservations, Reservation } from '../../models/reservation.models';
import { API_BASE_URL } from '../../services/auth.service';
import { MesReservationsPage } from './mes-reservations';

const URL = `${API_BASE_URL}/reservations/me`;

function resa(id: number, patch: Partial<Reservation>): Reservation {
  return {
    id, userId: 1, salleId: 3, salleNom: 'Salle Atlas', salleType: 'SALLE_REUNION', salleTypeLibelle: 'Salle de réunion',
    date: '2030-03-15', heureDebut: '10:00', heureFin: '12:00', typeReservation: 'INDIVIDUELLE', nombreParticipants: 1,
    statut: 'CONFIRMEE', statutPaiement: 'EN_ATTENTE', montantTotal: null, createdAt: '2026-12-01T10:00:00',
    ...patch,
  };
}

describe('MesReservationsPage (US12)', () => {
  let el: HTMLElement;
  let http: HttpTestingController;
  let detect: () => void;

  async function create(data: MesReservations): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [MesReservationsPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(MesReservationsPage);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    detect = () => fixture.detectChanges();
    detect();
    http.expectOne(URL).flush(data);
    detect();
  }

  const text = (selector: string) => el.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const tab = (name: 'aVenir' | 'passees') => {
    el.querySelector<HTMLButtonElement>(`[data-testid="tab-${name}"]`)!.click();
    detect();
  };

  afterEach(() => http.verify());

  it('onglet « À venir » par défaut : salle, date formatée, créneau, type, statut et paiement', async () => {
    await create({
      aVenir: [
        resa(1, {}),
        resa(2, { salleNom: 'Box Cèdre', typeReservation: 'GROUPE', nombreParticipants: 5, statutPaiement: 'PAYE', date: '2030-03-20' }),
      ],
      passees: [resa(3, { statut: 'TERMINEE' })],
    });

    expect(el.querySelector('[data-testid="tab-aVenir"]')!.getAttribute('aria-selected')).toBe('true');
    expect(text('[data-testid="tab-aVenir"]')).toContain('2');
    expect(text('[data-testid="tab-passees"]')).toContain('1');

    const first = '[data-testid="reservation-1"]';
    expect(text(first)).toContain('Salle Atlas');
    expect(text(first)).toContain('Salle de réunion');
    expect(text(first)).toContain('Vendredi 15 mars 2030');
    expect(text(`${first} [data-testid="creneau"]`)).toBe('schedule10:00 – 12:00');
    expect(text(`${first} [data-testid="type"]`)).toContain('Individuelle');
    expect(text(`${first} [data-testid="statut"]`)).toContain('Confirmée');
    expect(text(`${first} [data-testid="paiement"]`)).toContain('Paiement en attente');

    const second = '[data-testid="reservation-2"]';
    expect(text(`${second} [data-testid="type"]`)).toContain('Groupe · 5 participants');
    expect(text(`${second} [data-testid="paiement"]`)).toContain('Payé');
    expect(el.querySelector('[data-testid="reservation-3"]')).toBeNull();
  });

  it('onglet « Passées » : statuts Terminée et Annulée', async () => {
    await create({ aVenir: [], passees: [resa(3, { statut: 'TERMINEE', statutPaiement: 'PAYE' }), resa(4, { statut: 'ANNULEE' })] });
    tab('passees');
    expect(text('[data-testid="reservation-3"] [data-testid="statut"]')).toContain('Terminée');
    expect(text('[data-testid="reservation-4"] [data-testid="statut"]')).toContain('Annulée');
    expect(el.querySelector('[data-testid="empty-state"]')).toBeNull();
  });

  it('état vide : message et bouton vers la recherche de salles', async () => {
    await create({ aVenir: [], passees: [] });
    expect(text('[data-testid="empty-state"]')).toContain('Aucune réservation à venir');
    expect(el.querySelector('[data-testid="empty-cta"]')!.getAttribute('href')).toBe('/reserver');
    tab('passees');
    expect(text('[data-testid="empty-state"]')).toContain('Aucune réservation passée');
  });

  it('propose le QR Code sécurisé pour une réservation confirmée', async () => {
    await create({ aVenir: [resa(9, { qrCodeToken: 'jeton-signe' })], passees: [] });
    expect(el.querySelector('[data-testid="qr-show-9"]')?.textContent).toContain('Afficher mon QR Code');
  });

  it('erreur de chargement : message et bouton Réessayer', async () => {
    await TestBed.configureTestingModule({
      imports: [MesReservationsPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(MesReservationsPage);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(URL).flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    expect(el.textContent).toContain('Impossible de charger vos réservations');
  });
});
