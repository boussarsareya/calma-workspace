import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';

import { CreneauxValides, ReservationCreated, ReservationPreview } from '../../models/reservation.models';
import { Salle } from '../../models/salle.models';
import { API_BASE_URL } from '../../services/auth.service';
import { ReservationDialog, ReservationDialogData } from './reservation-dialog';

const SALLE: Salle = {
  id: 3, nom: 'Salle Atlas', capacite: 6, type: 'SALLE_REVISION', typeLibelle: 'Salle de révision',
  equipements: [], actif: true, dateCreation: '2026-01-10T10:00:00', photos: [],
};
const JOUR = '2030-03-15';
const CRENEAUX_URL = `${API_BASE_URL}/salles/3/creneaux-valides`;
const VALIDATE_URL = `${API_BASE_URL}/reservations/validate-slot`;
const PREVIEW_URL = `${API_BASE_URL}/reservations/preview`;
const CREATE_URL = `${API_BASE_URL}/reservations`;

/** 08:00-12:00, réservation existante 10:00-11:00 + battement 15 min : rien entre 09:45 et 11:15. */
const CRENEAUX: CreneauxValides = {
  salleId: 3, salleNom: 'Salle Atlas', salleTypeLibelle: 'Salle de révision', capacite: 6, date: JOUR, participants: 1,
  regles: { heureOuverture: '08:00', heureFermeture: '12:00', dureeMaxMinutes: 90, tempsBattementMinutes: 15, pasMinutes: 30 },
  plagesLibres: [{ heureDebut: '08:00', heureFin: '09:45' }, { heureDebut: '11:15', heureFin: '12:00' }],
  creneaux: [
    { heureDebut: '08:00', heuresFin: ['08:30', '09:00', '09:30'] },
    { heureDebut: '08:30', heuresFin: ['09:00', '09:30', '09:45'] },
    { heureDebut: '09:00', heuresFin: ['09:30', '09:45'] },
    { heureDebut: '11:15', heuresFin: ['11:45', '12:00'] },
    { heureDebut: '11:30', heuresFin: ['12:00'] },
  ],
};

describe('ReservationDialog (US09 + US13 + US15)', () => {
  let el: HTMLElement;
  let http: HttpTestingController;
  let detect: () => void;
  const close = vi.fn();

  async function create(data: ReservationDialogData): Promise<void> {
    close.mockReset();
    await TestBed.configureTestingModule({
      imports: [ReservationDialog],
      providers: [provideHttpClient(), provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: data }, { provide: MatDialogRef, useValue: { close } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(ReservationDialog);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    detect = () => fixture.detectChanges();
    detect();
  }

  const creneauxRequest = (): TestRequest => http.expectOne((r) => r.url === CRENEAUX_URL);
  const flushCreneaux = (body: CreneauxValides = CRENEAUX) => {
    creneauxRequest().flush(body);
    detect();
  };
  const btn = (testId: string) => el.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`);
  const click = (testId: string) => {
    btn(testId)!.click();
    detect();
  };
  const set = (id: string, v: string) => {
    const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = v;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    detect();
  };
  const preview = (patch: Partial<ReservationPreview> = {}): ReservationPreview => ({
    salleId: 3, salleNom: 'Salle Atlas', salleType: 'SALLE_REVISION', salleTypeLibelle: 'Salle de révision',
    date: JOUR, heureDebut: '08:00', heureFin: '09:00', dureeMinutes: 60,
    typeReservation: 'INDIVIDUELLE', nombreParticipants: 1,
    tarifConfigure: true, tarifHoraire: 10, tarifJournalier: 50, coutHoraire: 10,
    montantTotal: 10, tarifApplique: 'HORAIRE', economie: 0, devise: 'TND',
    ...patch,
  });
  const created = (): ReservationCreated => ({
    message: 'Votre réservation est confirmée : Salle Atlas, le 15/03/2030 de 08:00 à 09:00 (individuelle).',
    reservation: {
      id: 1, userId: 2, salleId: 3, salleNom: 'Salle Atlas', salleType: 'SALLE_REVISION', salleTypeLibelle: 'Salle de révision',
      date: JOUR, heureDebut: '08:00', heureFin: '09:00', typeReservation: 'INDIVIDUELLE', nombreParticipants: 1,
      statut: 'CONFIRMEE', statutPaiement: 'EN_ATTENTE', montantTotal: 10, createdAt: '2026-12-01T10:00:00',
    },
  });

  afterEach(() => http.verify());

  it('charge les créneaux pour la date et les participants ; bandeau des règles affiché', async () => {
    await create({ salle: SALLE, date: JOUR });
    const req = creneauxRequest();
    expect(req.request.params.get('date')).toBe(JOUR);
    expect(req.request.params.get('participants')).toBe('1');
    req.flush(CRENEAUX);
    detect();

    expect(el.querySelector('[data-testid="regles-bandeau"]')!.textContent)
      .toContain('Ouvert de 08h00 à 12h00 • Durée max : 1 h 30 • Battement entre séances : 15 min');
  });

  it('créneaux indisponibles ou bloqués par le battement non sélectionnables ; bouton récapitulatif désactivé sans créneau', async () => {
    await create({ salle: SALLE, date: JOUR });
    flushCreneaux();

    expect(btn('debut-08:00')!.disabled).toBe(false);
    expect(btn('debut-11:15')!.disabled).toBe(false);
    for (const bloque of ['09:30', '10:00', '10:30', '11:00']) {
      expect(btn(`debut-${bloque}`)!.disabled).toBe(true);
    }
    expect(btn('reservation-preview-btn')!.disabled).toBe(true);

    click('debut-08:00');
    expect([...el.querySelectorAll('[data-testid="fins"] button')].map((b) => b.textContent!.trim()))
      .toEqual(['08:30', '09:00', '09:30']);
    expect(btn('reservation-preview-btn')!.disabled).toBe(true);
  });

  it('US15 : pré-validation -> récapitulatif (/preview) sans création -> confirmation (/reservations) avec montant figé', async () => {
    await create({ salle: SALLE, date: JOUR });
    flushCreneaux();
    click('debut-08:00');
    click('fin-09:00');

    const validation = http.expectOne(VALIDATE_URL);
    expect(validation.request.body).toEqual({
      salleId: 3, date: JOUR, heureDebut: '08:00', heureFin: '09:00', typeReservation: 'INDIVIDUELLE', nombreParticipants: 1,
    });
    expect(btn('reservation-preview-btn')!.disabled).toBe(true);
    validation.flush({ valide: true, message: 'Créneau disponible', nombreParticipants: 1 });
    detect();
    expect(el.querySelector('[data-testid="validation-ok"]')).not.toBeNull();
    expect(btn('reservation-preview-btn')!.disabled).toBe(false);

    // Étape récapitulatif : appelle /preview sans appeler POST /reservations
    click('reservation-preview-btn');
    const previewReq = http.expectOne(PREVIEW_URL);
    expect(previewReq.request.method).toBe('POST');
    http.expectNone(CREATE_URL);
    previewReq.flush(preview({ coutHoraire: 60, montantTotal: 50, tarifApplique: 'JOURNALIER', economie: 10 }));
    detect();

    expect(el.querySelector('[data-testid="reservation-recap-step"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="recap-montant"]')?.textContent).toContain('50,000 DT');
    expect(el.querySelector('[data-testid="recap-avantage-journalier"]')?.textContent)
      .toContain('Tarif journalier avantageux appliqué automatiquement');

    // Confirmation définitive
    click('reservation-submit');
    const creation = http.expectOne(CREATE_URL);
    expect(creation.request.method).toBe('POST');
    expect(creation.request.body.heureFin).toBe('09:00');
    creation.flush(created(), { status: 201, statusText: 'Created' });
    detect();

    expect(el.querySelector('[data-testid="confirmation-message"]')?.textContent).toContain('confirmée');
    expect(el.querySelector('[data-testid="confirmation-montant"]')?.textContent).toContain('10,000 DT');
    click('confirmation-close');
    expect(close).toHaveBeenCalledWith(expect.objectContaining({ id: 1, montantTotal: 10 }));
  });

  it('US15 : « Annuler / Modifier » revient au formulaire sans rien créer en base', async () => {
    await create({ salle: SALLE, date: JOUR, heureDebut: '11:15', heureFin: '12:00' });
    flushCreneaux();
    http.expectOne(VALIDATE_URL).flush({ valide: true, message: 'Créneau disponible', nombreParticipants: 1 });
    detect();

    click('reservation-preview-btn');
    http.expectOne(PREVIEW_URL).flush(preview({ heureDebut: '11:15', heureFin: '12:00', dureeMinutes: 45 }));
    detect();
    expect(el.querySelector('[data-testid="reservation-recap-step"]')).not.toBeNull();

    click('recap-modifier');
    http.expectNone(CREATE_URL);
    expect(el.querySelector('[data-testid="reservation-recap-step"]')).toBeNull();
    expect(btn('debut-11:15')!.getAttribute('aria-checked')).toBe('true');
  });

  it('pré-validation refusée (409) : message affiché, récapitulatif reste désactivé', async () => {
    await create({ salle: SALLE, date: JOUR });
    flushCreneaux();
    click('debut-08:00');
    click('fin-09:30');
    http.expectOne(VALIDATE_URL).flush(
      { status: 409, message: 'Ce créneau n\'est pas disponible : la salle « Salle Atlas » est déjà réservée de 09:00 à 10:00 le 15/03/2030.', fieldErrors: [] },
      { status: 409, statusText: 'Conflict' },
    );
    detect();
    expect(el.querySelector('[data-testid="validation-ko"]')?.textContent).toContain('déjà réservée');
    expect(btn('reservation-preview-btn')!.disabled).toBe(true);
  });

  it('groupe : participants > capacité bloqué côté client (aucune recherche) ; capacité refusée par le serveur affichée', async () => {
    await create({ salle: SALLE, date: JOUR });
    flushCreneaux();

    click('type-GROUPE');
    expect(el.querySelector('[data-testid="criteres-manquants"]')).not.toBeNull();
    set('nombreParticipants', '7');
    expect(el.querySelector('[data-testid="nombreParticipants-error"]')?.textContent).toContain('au maximum 6');
    http.expectNone((r) => r.url === CRENEAUX_URL);

    set('nombreParticipants', '5');
    const req = creneauxRequest();
    expect(req.request.params.get('participants')).toBe('5');
    req.flush(
      { status: 400, message: 'Des champs sont invalides', fieldErrors: [{ field: 'participants', message: 'La salle « Salle Atlas » accueille au maximum 4 personnes' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    detect();
    expect(el.querySelector('[data-testid="creneaux-error"]')?.textContent).toContain('au maximum 4 personnes');
    expect(btn('reservation-preview-btn')!.disabled).toBe(true);
  });

  it('aucun créneau ce jour-là : message et invitation à changer de date', async () => {
    await create({ salle: SALLE, date: JOUR });
    flushCreneaux({ ...CRENEAUX, plagesLibres: [], creneaux: [] });
    expect(el.querySelector('[data-testid="aucun-creneau"]')?.textContent).toContain('Aucun créneau disponible');
  });

  it('créneau transmis à l\'ouverture (recherche US08) : présélectionné et pré-validé s\'il est disponible', async () => {
    await create({ salle: SALLE, date: JOUR, heureDebut: '11:15', heureFin: '12:00' });
    flushCreneaux();
    const validation = http.expectOne(VALIDATE_URL);
    expect(validation.request.body.heureDebut).toBe('11:15');
    validation.flush({ valide: true, message: 'Créneau disponible', nombreParticipants: 1 });
    detect();
    expect(btn('debut-11:15')!.getAttribute('aria-checked')).toBe('true');
    expect(btn('reservation-preview-btn')!.disabled).toBe(false);
  });
});
