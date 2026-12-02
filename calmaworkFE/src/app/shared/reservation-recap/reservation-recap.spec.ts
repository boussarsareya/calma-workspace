import { TestBed } from '@angular/core/testing';

import { ReservationPreview } from '../../models/reservation.models';
import { ReservationRecap } from './reservation-recap';

const BASE_PREVIEW: ReservationPreview = {
  salleId: 3,
  salleNom: 'Salle Atlas',
  salleType: 'SALLE_REUNION',
  salleTypeLibelle: 'Salle de réunion',
  date: '2030-03-15',
  heureDebut: '10:00',
  heureFin: '12:00',
  dureeMinutes: 120,
  typeReservation: 'INDIVIDUELLE',
  nombreParticipants: 1,
  tarifConfigure: true,
  tarifHoraire: 10,
  tarifJournalier: 50,
  coutHoraire: 20,
  montantTotal: 20,
  tarifApplique: 'HORAIRE',
  economie: 0,
  devise: 'TND',
};

describe('ReservationRecap (US15)', () => {
  async function render(preview: ReservationPreview): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [ReservationRecap],
    }).compileComponents();
    const fixture = TestBed.createComponent(ReservationRecap);
    fixture.componentRef.setInput('preview', preview);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  const text = (el: HTMLElement, testId: string) =>
    el.querySelector(`[data-testid="${testId}"]`)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  it('affiche les informations complètes et le tarif horaire pour une réservation courte (2h -> 20 DT)', async () => {
    const el = await render(BASE_PREVIEW);

    expect(text(el, 'recap-salle')).toContain('Salle Atlas');
    expect(text(el, 'recap-salle')).toContain('Salle de réunion');
    expect(text(el, 'recap-date')).toBe('Vendredi 15 mars 2030');
    expect(text(el, 'recap-creneau')).toContain('10:00 – 12:00');
    expect(text(el, 'recap-creneau')).toContain('2 h');
    expect(text(el, 'recap-type')).toBe('Individuelle');
    expect(text(el, 'recap-participants')).toBe('1 participant');
    expect(text(el, 'recap-montant')).toContain('20,000 DT');
    expect(text(el, 'recap-tarif-badge')).toContain('Tarif horaire');
    expect(el.querySelector('[data-testid="recap-avantage-journalier"]')).toBeNull();
  });

  it('affiche la mention automatique du tarif journalier avantageux pour une réservation longue (6h -> 50 DT au lieu de 60 DT)', async () => {
    const el = await render({
      ...BASE_PREVIEW,
      heureDebut: '09:00',
      heureFin: '15:00',
      dureeMinutes: 360,
      typeReservation: 'GROUPE',
      nombreParticipants: 5,
      coutHoraire: 60,
      montantTotal: 50,
      tarifApplique: 'JOURNALIER',
      economie: 10,
    });

    expect(text(el, 'recap-type')).toBe('En groupe');
    expect(text(el, 'recap-participants')).toBe('5 participants');
    expect(text(el, 'recap-montant')).toContain('50,000 DT');
    expect(text(el, 'recap-tarif-badge')).toContain('Tarif journalier');
    expect(text(el, 'recap-avantage-journalier')).toContain('Tarif journalier avantageux appliqué automatiquement');
    expect(text(el, 'recap-avantage-journalier')).toContain('60,000 DT');
    expect(text(el, 'recap-avantage-journalier')).toContain('10,000 DT');
  });

  it('gère un type de salle sans tarif configuré sans erreur', async () => {
    const el = await render({
      ...BASE_PREVIEW,
      tarifConfigure: false,
      tarifHoraire: null,
      tarifJournalier: null,
      coutHoraire: null,
      montantTotal: null,
      tarifApplique: null,
      economie: null,
    });

    expect(text(el, 'recap-tarif-non-configure')).toContain('Tarif non configuré');
    expect(el.querySelector('[data-testid="recap-montant"]')).toBeNull();
  });
});
