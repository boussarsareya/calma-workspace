import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { Equipement, Salle } from '../../models/salle.models';
import { API_BASE_URL } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { GerantSalles } from './gerant-salles';

const SALLES_URL = `${API_BASE_URL}/gerant/salles`;
const EQUIPEMENTS_URL = `${API_BASE_URL}/gerant/equipements`;

const EQUIPEMENTS: Equipement[] = [
  { id: 1, nom: 'Projecteur' },
  { id: 2, nom: 'Wi-Fi' },
  { id: 3, nom: 'Écran' },
];

const SALLE: Salle = {
  id: 10, nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion',
  equipements: [{ id: 1, nom: 'Projecteur' }, { id: 2, nom: 'Wi-Fi' }], actif: true, dateCreation: '2026-01-15T10:00:00',
};
const SALLE_INACTIVE: Salle = {
  id: 11, nom: 'Salle Brume', capacite: 4, type: 'SALLE_INDIVIDUELLE', typeLibelle: 'Salle individuelle',
  equipements: [], actif: false, dateCreation: '2026-01-14T10:00:00',
};

describe('GerantSalles', () => {
  let fixture: ComponentFixture<GerantSalles>;
  let el: HTMLElement;
  let http: HttpTestingController;
  const notifications = { success: vi.fn(), error: vi.fn() };

  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();
  const input = (id: string) => el.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
  const rows = () => el.querySelectorAll('[data-testid="salles-table"] tr.mat-mdc-row');

  function setValue(id: string, value: string): void {
    const field = input(id);
    field.value = value;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  function fillValidForm(): void {
    setValue('nom', 'Salle Atlas');
    setValue('capacite', '12');
    setValue('type', 'SALLE_REUNION');
  }

  function check(equipementId: number): void {
    el.querySelector<HTMLInputElement>(`[data-testid="equipement-${equipementId}"] input`)!.click();
    fixture.detectChanges();
  }

  async function submit(): Promise<void> {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function create(salles: Salle[] = [SALLE, SALLE_INACTIVE]): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [GerantSalles],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: NotificationService, useValue: notifications },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(GerantSalles);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(SALLES_URL).flush(salles);
    http.expectOne(EQUIPEMENTS_URL).flush(EQUIPEMENTS);
    fixture.detectChanges();
  }

  beforeEach(() => {
    notifications.success.mockReset();
    notifications.error.mockReset();
  });

  afterEach(() => http?.verify());

  it('CA4 : affiche la liste des salles avec capacité, type, équipements et statut (icône + texte)', async () => {
    await create();

    expect(rows()).toHaveLength(2);
    expect(rows()[0].textContent).toContain('Salle Atlas');
    expect(rows()[0].textContent).toContain('12');
    expect(rows()[0].textContent).toContain('Salle de réunion');
    expect(rows()[0].textContent).toContain('Projecteur');
    expect(rows()[0].textContent).toContain('Wi-Fi');
    expect(text('state-10')).toContain('Active');
    expect(text('state-11')).toContain('Désactivée');
    expect(rows()[1].textContent).toContain('Aucun');
  });

  it('liste vide : état vide', async () => {
    await create([]);

    expect(el.textContent).toContain('Aucune salle');
  });

  it('propose les quatre types et les équipements du catalogue en cases à cocher', async () => {
    await create();

    const types = Array.from(input('type').querySelectorAll('option')).map((o) => o.getAttribute('value'));
    expect(types).toEqual(['', 'SALLE_INDIVIDUELLE', 'SALLE_REVISION', 'SALLE_REUNION', 'SALLE_FORMATION_GROUPE']);
    expect(el.querySelectorAll('mat-checkbox')).toHaveLength(3);
  });

  it('CA3 : formulaire incomplet, aucune requête et messages sous les champs', async () => {
    await create();
    await submit();

    expect(text('nom-error')).toBe('Le nom de la salle est obligatoire.');
    expect(text('capacite-error')).toBe('La capacité est obligatoire.');
    expect(text('type-error')).toBe('Le type de salle est obligatoire.');
    http.expectNone(SALLES_URL);
  });

  it('CA3 : capacité 0 ou décimale refusée côté client', async () => {
    await create();
    fillValidForm();
    setValue('capacite', '0');
    await submit();
    expect(text('capacite-error')).toBe('La capacité doit être supérieure ou égale à 1.');

    setValue('capacite', '2.5');
    await submit();
    expect(text('capacite-error')).toBe('La capacité doit être un nombre entier.');
    http.expectNone(SALLES_URL);
  });

  it('CA1/CA2 : envoie nom, capacité, type et équipements cochés, ajoute la salle en tête et notifie', async () => {
    await create([SALLE_INACTIVE]);
    fillValidForm();
    check(1);
    check(3);
    await submit();

    const req = http.expectOne(SALLES_URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', equipementIds: [1, 3], nouveauxEquipements: [],
    });
    req.flush(SALLE);
    http.expectOne(EQUIPEMENTS_URL).flush(EQUIPEMENTS); // catalogue rechargé après création
    fixture.detectChanges();

    expect(rows()).toHaveLength(2);
    expect(rows()[0].textContent).toContain('Salle Atlas');
    expect(notifications.success).toHaveBeenCalledWith(expect.stringContaining('Salle Atlas'));
  });

  it('après création : formulaire vidé, équipements décochés, aucune erreur affichée', async () => {
    await create();
    fillValidForm();
    check(2);
    await submit();
    http.expectOne(SALLES_URL).flush(SALLE);
    http.expectOne(EQUIPEMENTS_URL).flush(EQUIPEMENTS);
    fixture.detectChanges();

    expect(input('nom').value).toBe('');
    expect(input('capacite').value).toBe('');
    expect(input('type').value).toBe('');
    expect(el.querySelectorAll('mat-checkbox input:checked')).toHaveLength(0);
    expect(text('nom-error')).toBeUndefined();
    expect(text('capacite-error')).toBeUndefined();
  });

  it('équipement à la volée : ajouté en puce, retirable, envoyé dans nouveauxEquipements sans doublon', async () => {
    await create();
    fillValidForm();

    setValue('nouvelEquipement', '  Visioconférence ');
    el.querySelector<HTMLButtonElement>('[data-testid="add-equipement"]')!.click();
    fixture.detectChanges();
    setValue('nouvelEquipement', 'visioconférence'); // doublon (casse ignorée) : ignoré
    el.querySelector<HTMLButtonElement>('[data-testid="add-equipement"]')!.click();
    setValue('nouvelEquipement', 'Micro');
    el.querySelector<HTMLButtonElement>('[data-testid="add-equipement"]')!.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-testid="nouveaux"] .chip')).toHaveLength(2);

    el.querySelector<HTMLButtonElement>('button[aria-label="Retirer Micro"]')!.click();
    fixture.detectChanges();
    await submit();

    expect(http.expectOne(SALLES_URL).request.body.nouveauxEquipements).toEqual(['Visioconférence']);
  });

  it('un équipement saisi qui existe au catalogue est coché au lieu d\'être recréé', async () => {
    await create();
    fillValidForm();

    setValue('nouvelEquipement', 'WI-FI');
    el.querySelector<HTMLButtonElement>('[data-testid="add-equipement"]')!.click();
    fixture.detectChanges();
    await submit();

    const body = http.expectOne(SALLES_URL).request.body;
    expect(body.equipementIds).toEqual([2]);
    expect(body.nouveauxEquipements).toEqual([]);
  });

  it('un équipement saisi mais pas encore ajouté est pris en compte à l\'envoi', async () => {
    await create();
    fillValidForm();
    setValue('nouvelEquipement', 'Micro');
    await submit();

    expect(http.expectOne(SALLES_URL).request.body.nouveauxEquipements).toEqual(['Micro']);
  });

  it('409 : « une salle porte déjà ce nom » sous le champ nom, la saisie est conservée', async () => {
    await create();
    fillValidForm();
    await submit();

    http.expectOne(SALLES_URL).flush(
      { status: 409, message: 'Une salle existe déjà', fieldErrors: [{ field: 'nom', message: 'Une salle porte déjà ce nom' }] },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(text('nom-error')).toBe('Une salle porte déjà ce nom');
    expect(input('nom').value).toBe('Salle Atlas');
    expect(rows()).toHaveLength(2);
    expect(notifications.success).not.toHaveBeenCalled();
  });

  it('400 : erreurs du serveur par champ, et message général pour un champ sans contrôle (equipementIds)', async () => {
    await create();
    fillValidForm();
    await submit();

    http.expectOne(SALLES_URL).flush(
      {
        status: 400, message: 'Des champs sont invalides',
        fieldErrors: [
          { field: 'capacite', message: 'La capacité doit être supérieure ou égale à 1' },
          { field: 'equipementIds', message: 'Un équipement sélectionné n\'existe pas' },
        ],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(text('capacite-error')).toBe('La capacité doit être supérieure ou égale à 1');
    expect(text('error-message')).toContain('Un équipement sélectionné n\'existe pas');
  });

  it('erreur de chargement de la liste : message et bouton Réessayer', async () => {
    await TestBed.configureTestingModule({
      imports: [GerantSalles],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(GerantSalles);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne(SALLES_URL).flush({}, { status: 500, statusText: 'Server Error' });
    http.expectOne(EQUIPEMENTS_URL).flush(EQUIPEMENTS);
    fixture.detectChanges();

    expect(text('load-error')).toContain('Impossible de charger');
    expect(el.querySelector('.salles__retry')).not.toBeNull();
  });
});
