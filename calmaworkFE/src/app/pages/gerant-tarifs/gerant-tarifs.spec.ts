import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Tarif } from '../../models/tarif.models';
import { API_BASE_URL } from '../../services/auth.service';
import { GerantTarifs } from './gerant-tarifs';

const URL = `${API_BASE_URL}/tarifs`;
const TARIFS: Tarif[] = [
  { typeSalle: 'SALLE_INDIVIDUELLE', typeLibelle: 'Salle individuelle', tarifHoraire: null, tarifJournalier: null, devise: 'TND', configure: false, updatedAt: null },
  { typeSalle: 'SALLE_REVISION', typeLibelle: 'Salle de révision', tarifHoraire: 5, tarifJournalier: 30, devise: 'TND', configure: true, updatedAt: '2026-12-01T10:00:00' },
  { typeSalle: 'SALLE_REUNION', typeLibelle: 'Salle de réunion', tarifHoraire: 10, tarifJournalier: 50, devise: 'TND', configure: true, updatedAt: '2026-12-01T10:00:00' },
  { typeSalle: 'SALLE_FORMATION_GROUPE', typeLibelle: 'Salle de formation de groupe', tarifHoraire: null, tarifJournalier: null, devise: 'TND', configure: false, updatedAt: null },
];

describe('GerantTarifs (US14)', () => {
  let el: HTMLElement;
  let http: HttpTestingController;
  let detect: () => void;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GerantTarifs],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    const fixture = TestBed.createComponent(GerantTarifs);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    detect = () => fixture.detectChanges();
    detect();
    http.expectOne(URL).flush(TARIFS);
    detect();
  });

  afterEach(() => http.verify());

  const input = (id: string) => el.querySelector<HTMLInputElement>(`#${id}`)!;
  const set = (id: string, v: string) => {
    const field = input(id);
    field.value = v;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('blur'));
    detect();
  };
  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const saveBtn = () => el.querySelector<HTMLButtonElement>('[data-testid="save-all"]')!;

  it('une carte par type, pré-remplie ; types sans tarif signalés ; bouton désactivé sans modification', () => {
    expect(el.querySelectorAll('section.tarif')).toHaveLength(4);
    expect(input('SALLE_REUNION-horaire').value).toBe('10');
    expect(input('SALLE_REUNION-journalier').value).toBe('50');
    expect(input('SALLE_INDIVIDUELLE-horaire').value).toBe('');
    expect(el.querySelector('[data-testid="non-configure-SALLE_INDIVIDUELLE"]')).not.toBeNull();
    expect(text('nb-configures')).toContain('2 / 4');
    expect(input('SALLE_REUNION-horaire').getAttribute('min')).toBe('0.1');
    expect(input('SALLE_REUNION-horaire').getAttribute('step')).toBe('0.5');
    expect(saveBtn().disabled).toBe(true);
  });

  it('aperçu : 3 h au tarif horaire, seuil du tarif journalier', () => {
    expect(text('apercu-SALLE_REUNION')).toContain('30,000 DT (tarif horaire)');
    expect(text('apercu-SALLE_REUNION')).toContain('Au-delà de 5 h, le tarif journalier est appliqué');
    set('SALLE_REUNION-journalier', '25');
    expect(text('apercu-SALLE_REUNION')).toContain('25,000 DT (tarif journalier)');
  });

  it('« Enregistrer les tarifs » : PUT des seules cartes modifiées, puis message de confirmation', () => {
    set('SALLE_REUNION-horaire', '12.5');
    set('SALLE_INDIVIDUELLE-horaire', '4');
    set('SALLE_INDIVIDUELLE-journalier', '20');
    expect(saveBtn().disabled).toBe(false);
    saveBtn().click();
    detect();

    const reunion = http.expectOne(`${URL}/SALLE_REUNION`);
    expect(reunion.request.method).toBe('PUT');
    expect(reunion.request.body).toEqual({ tarifHoraire: 12.5, tarifJournalier: 50 });
    const individuelle = http.expectOne(`${URL}/SALLE_INDIVIDUELLE`);
    expect(individuelle.request.body).toEqual({ tarifHoraire: 4, tarifJournalier: 20 });
    http.expectNone(`${URL}/SALLE_REVISION`);

    reunion.flush({ ...TARIFS[2], tarifHoraire: 12.5 });
    individuelle.flush({ ...TARIFS[0], tarifHoraire: 4, tarifJournalier: 20, configure: true }, { status: 201, statusText: 'Created' });
    detect();

    expect(text('success-message')).toContain('2 tarifs enregistrés');
    expect(text('success-message')).toContain('les réservations existantes gardent leur montant');
    expect(text('nb-configures')).toContain('3 / 4');
    expect(saveBtn().disabled).toBe(true);
  });

  it('validation client : tarif nul, négatif ou journalier < horaire -> aucune requête', () => {
    set('SALLE_REUNION-horaire', '0');
    saveBtn().click();
    detect();
    expect(text('horaire-error-SALLE_REUNION')).toContain('au moins 0,1 DT');

    set('SALLE_REUNION-horaire', '-3');
    expect(text('horaire-error-SALLE_REUNION')).toContain('au moins 0,1 DT');

    set('SALLE_REUNION-horaire', '60');
    expect(text('cross-error-SALLE_REUNION')).toContain('au moins égal au tarif horaire');
    saveBtn().click();
    detect();
    http.expectNone((r) => r.url.startsWith(URL));
  });

  it('erreur 400 du serveur affichée sous le champ concerné', () => {
    set('SALLE_REUNION-horaire', '11');
    saveBtn().click();
    detect();
    http.expectOne(`${URL}/SALLE_REUNION`).flush(
      { status: 400, message: 'Des champs sont invalides', fieldErrors: [{ field: 'tarifJournalier', message: 'Le tarif journalier doit être au moins égal au tarif horaire' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    detect();
    expect(text('journalier-error-SALLE_REUNION')).toContain('au moins égal au tarif horaire');
    expect(el.querySelector('[data-testid="success-message"]')).toBeNull();
  });
});
