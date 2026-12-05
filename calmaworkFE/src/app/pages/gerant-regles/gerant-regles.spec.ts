import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { RegleReservation } from '../../models/regle-reservation.models';
import { API_BASE_URL } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { GerantRegles } from './gerant-regles';

const URL = `${API_BASE_URL}/regles-reservation`;

const REGLES: RegleReservation[] = [
  { typeSalle: 'SALLE_INDIVIDUELLE', typeLibelle: 'Salle individuelle', heureOuverture: '08:00', heureFermeture: '20:00',
    dureeMaxMinutes: 240, tempsBattementMinutes: 15, parDefaut: true, updatedAt: null },
  { typeSalle: 'SALLE_REVISION', typeLibelle: 'Salle de révision', heureOuverture: '08:00', heureFermeture: '20:00',
    dureeMaxMinutes: 240, tempsBattementMinutes: 15, parDefaut: true, updatedAt: null },
  { typeSalle: 'SALLE_REUNION', typeLibelle: 'Salle de réunion', heureOuverture: '09:00', heureFermeture: '18:00',
    dureeMaxMinutes: 120, tempsBattementMinutes: 30, parDefaut: false, updatedAt: '2026-11-20T10:00:00' },
  { typeSalle: 'SALLE_FORMATION_GROUPE', typeLibelle: 'Salle de formation de groupe', heureOuverture: '08:00',
    heureFermeture: '20:00', dureeMaxMinutes: 240, tempsBattementMinutes: 15, parDefaut: true, updatedAt: null },
];

/** US06 : paramétrage des règles de réservation par type de salle. */
describe('GerantRegles', () => {
  let fixture: ComponentFixture<GerantRegles>;
  let el: HTMLElement;
  let http: HttpTestingController;
  const notifications = { success: vi.fn(), error: vi.fn() };

  const input = (id: string) => el.querySelector<HTMLInputElement>(`#${id}`)!;
  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();

  function setValue(id: string, value: string): void {
    input(id).value = value;
    input(id).dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  async function save(type: string): Promise<void> {
    el.querySelector<HTMLButtonElement>(`[data-testid="save-${type}"]`)!.click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [GerantRegles],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: NotificationService, useValue: notifications },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(GerantRegles);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(URL).flush(REGLES);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('affiche une carte par type de salle, pré-remplie, avec un badge pour les valeurs par défaut', () => {
    expect(el.querySelectorAll('section.regle')).toHaveLength(4);
    expect(input('SALLE_REUNION-ouverture').value).toBe('09:00');
    expect(input('SALLE_REUNION-fermeture').value).toBe('18:00');
    expect(input('SALLE_REUNION-dureeMax').value).toBe('120');
    expect(input('SALLE_REUNION-battement').value).toBe('30');
    expect(el.querySelector('[data-testid="defaut-SALLE_REUNION"]')).toBeNull();
    expect(text('defaut-SALLE_INDIVIDUELLE')).toContain('Valeurs par défaut');
  });

  it('enregistre les règles d\'un type (PUT) et confirme par une notification', async () => {
    setValue('SALLE_REUNION-ouverture', '08:30');
    setValue('SALLE_REUNION-dureeMax', '180');
    await save('SALLE_REUNION');

    const req = http.expectOne(`${URL}/SALLE_REUNION`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      heureOuverture: '08:30', heureFermeture: '18:00', dureeMaxMinutes: 180, tempsBattementMinutes: 30,
    });
    req.flush({ ...REGLES[2], heureOuverture: '08:30', dureeMaxMinutes: 180 });

    expect(notifications.success).toHaveBeenCalledWith('Règles enregistrées pour « Salle de réunion ».');
  });

  it('le badge « Valeurs par défaut » disparaît après le premier enregistrement', async () => {
    await save('SALLE_INDIVIDUELLE');
    http.expectOne(`${URL}/SALLE_INDIVIDUELLE`).flush({ ...REGLES[0], parDefaut: false });
    fixture.detectChanges();

    expect(el.querySelector('[data-testid="defaut-SALLE_INDIVIDUELLE"]')).toBeNull();
  });

  it('validation client : ouverture >= fermeture, aucune requête', async () => {
    setValue('SALLE_REUNION-ouverture', '18:00');
    await save('SALLE_REUNION');

    expect(text('cross-error-SALLE_REUNION')).toContain('postérieure à l\'heure d\'ouverture');
    http.expectNone(`${URL}/SALLE_REUNION`);
  });

  it('validation client : durée max supérieure à l\'amplitude, aucune requête', async () => {
    setValue('SALLE_REUNION-dureeMax', '600'); // 09:00-18:00 = 9 h = 540 min
    await save('SALLE_REUNION');

    expect(text('cross-error-SALLE_REUNION')).toContain('amplitude d\'ouverture (9 h)');
    http.expectNone(`${URL}/SALLE_REUNION`);
  });

  it('validation client : battement négatif et durée max nulle refusés', async () => {
    setValue('SALLE_REUNION-battement', '-5');
    setValue('SALLE_REUNION-dureeMax', '0');
    await save('SALLE_REUNION');

    expect(text('battement-error-SALLE_REUNION')).toBe('Le temps de battement ne peut pas être négatif.');
    expect(text('dureeMax-error-SALLE_REUNION')).toBe('La durée maximale doit être supérieure à 0.');
    http.expectNone(`${URL}/SALLE_REUNION`);
  });

  it('400 du serveur : message affiché sous le champ concerné', async () => {
    await save('SALLE_REUNION');
    http.expectOne(`${URL}/SALLE_REUNION`).flush(
      { status: 400, message: 'Des champs sont invalides',
        fieldErrors: [{ field: 'tempsBattementMinutes', message: 'Le temps de battement ne peut pas être négatif' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(text('battement-error-SALLE_REUNION')).toBe('Le temps de battement ne peut pas être négatif');
    expect(notifications.success).not.toHaveBeenCalled();
  });

  it('vue d\'ensemble calculée sur les règles enregistrées (1 type sur 4 configuré)', () => {
    expect(text('ov-configures')).toBe('1 / 4');
    expect(el.textContent).toContain('À compléter');
    expect(el.textContent).toContain('08:00 – 20:00'); // horaires les plus fréquents
  });

  it('résumé mis à jour en direct, indicateur de modifications non enregistrées et bouton Annuler', () => {
    expect(text('summary-SALLE_REUNION')).toContain('120 min = 2 h');
    expect(el.querySelector('[data-testid="dirty-SALLE_REUNION"]')).toBeNull();

    setValue('SALLE_REUNION-dureeMax', '90');
    expect(text('summary-SALLE_REUNION')).toContain('90 min = 1 h 30');
    expect(el.querySelector('[data-testid="dirty-SALLE_REUNION"]')).not.toBeNull();

    el.querySelector<HTMLButtonElement>('[data-testid="carte-SALLE_REUNION"] .cw-btn--ghost')!.click();
    fixture.detectChanges();
    expect(input('SALLE_REUNION-dureeMax').value).toBe('120');
    expect(el.querySelector('[data-testid="dirty-SALLE_REUNION"]')).toBeNull();
  });
});
