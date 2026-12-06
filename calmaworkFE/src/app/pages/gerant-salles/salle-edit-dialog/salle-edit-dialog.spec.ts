import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';

import { Salle } from '../../../models/salle.models';
import { API_BASE_URL } from '../../../services/auth.service';
import { SalleEditDialog, SalleEditDialogData } from './salle-edit-dialog';

const SALLE: Salle = {
  id: 10, nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion',
  equipements: [{ id: 1, nom: 'Projecteur' }], actif: true, dateCreation: '2026-01-15T10:00:00', photos: [],
};
const DATA: SalleEditDialogData = { salle: SALLE, equipements: [{ id: 1, nom: 'Projecteur' }, { id: 2, nom: 'Wi-Fi' }] };

/** US05 : modale de modification d'une salle. */
describe('SalleEditDialog', () => {
  let fixture: ComponentFixture<SalleEditDialog>;
  let el: HTMLElement;
  let http: HttpTestingController;
  const close = vi.fn();

  const input = (id: string) => el.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();

  function setValue(id: string, value: string): void {
    const field = input(id);
    field.value = value;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  async function submit(): Promise<void> {
    el.querySelector<HTMLButtonElement>('[data-testid="edit-submit"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    close.mockReset();
    await TestBed.configureTestingModule({
      imports: [SalleEditDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: DATA },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(SalleEditDialog);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('est pré-remplie avec les données de la salle', () => {
    expect(input('edit-nom').value).toBe('Salle Atlas');
    expect(input('edit-capacite').value).toBe('12');
    expect(input('edit-type').value).toBe('SALLE_REUNION');
    expect(el.querySelector('[data-testid="edit-equipement-1"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelector('[data-testid="edit-equipement-2"]')!.getAttribute('aria-pressed')).toBe('false');
  });

  it('envoie PUT avec les nouvelles valeurs et se ferme avec la salle mise à jour', async () => {
    setValue('edit-nom', ' Salle Orion ');
    setValue('edit-capacite', '20');
    setValue('edit-type', 'SALLE_FORMATION_GROUPE');
    el.querySelector<HTMLButtonElement>('[data-testid="edit-equipement-2"]')!.click();
    el.querySelector<HTMLButtonElement>('[data-testid="edit-equipement-1"]')!.click();
    fixture.detectChanges();
    await submit();

    const req = http.expectOne(`${API_BASE_URL}/gerant/salles/10`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      nom: 'Salle Orion', capacite: 20, type: 'SALLE_FORMATION_GROUPE', equipementIds: [2], nouveauxEquipements: [],
    });
    const updated = { ...SALLE, nom: 'Salle Orion' };
    req.flush(updated);
    const photoReq = http.expectOne(`${API_BASE_URL}/gerant/salles/10/photos`);
    expect(photoReq.request.method).toBe('PUT');
    expect(photoReq.request.body).toBeInstanceOf(FormData);
    photoReq.flush(updated);

    expect(close).toHaveBeenCalledWith(updated);
  });

  it('validation côté client : capacité 0 refusée, aucune requête', async () => {
    setValue('edit-capacite', '0');
    await submit();

    expect(text('edit-capacite-error')).toBe('La capacité doit être supérieure ou égale à 1.');
    http.expectNone(`${API_BASE_URL}/gerant/salles/10`);
    expect(close).not.toHaveBeenCalled();
  });

  it('409 : nom déjà pris affiché sous le champ, la modale reste ouverte', async () => {
    setValue('edit-nom', 'Salle Brume');
    await submit();

    http.expectOne(`${API_BASE_URL}/gerant/salles/10`).flush(
      { status: 409, message: 'Une salle existe déjà', fieldErrors: [{ field: 'nom', message: 'Une salle porte déjà ce nom' }] },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(text('edit-nom-error')).toBe('Une salle porte déjà ce nom');
    expect(close).not.toHaveBeenCalled();
  });

  it('404 : la salle n\'existe plus', async () => {
    await submit();
    http.expectOne(`${API_BASE_URL}/gerant/salles/10`).flush({}, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(text('edit-error-message')).toContain('n\'existe plus');
  });
});

describe('SalleEditDialog (création)', () => {
  it('formulaire vide, POST /gerant/salles avec les équipements choisis et un nouvel équipement', async () => {
    const close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [SalleEditDialog],
      providers: [provideHttpClient(), provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: { equipements: DATA.equipements } }, { provide: MatDialogRef, useValue: { close } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(SalleEditDialog);
    const el: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    expect(el.textContent).toContain('Nouvelle salle');
    const set = (id: string, v: string) => {
      const f = el.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
      f.value = v;
      f.dispatchEvent(new Event(f instanceof HTMLSelectElement ? 'change' : 'input'));
    };
    set('edit-nom', 'Salle Atlas');
    set('edit-capacite', '12');
    set('edit-type', 'SALLE_REUNION');
    el.querySelector<HTMLButtonElement>('[data-testid="edit-equipement-2"]')!.click();
    set('edit-nouvelEquipement', 'Micro');
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('[data-testid="edit-submit"]')!.click();
    fixture.detectChanges();

    const req = http.expectOne(`${API_BASE_URL}/gerant/salles`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', equipementIds: [2], nouveauxEquipements: ['Micro'] });
    const created = { ...SALLE, id: 20 };
    req.flush(created);
    const photoReq = http.expectOne(`${API_BASE_URL}/gerant/salles/20/photos`);
    expect(photoReq.request.method).toBe('PUT');
    expect(photoReq.request.body).toBeInstanceOf(FormData);
    photoReq.flush(created);
    expect(close).toHaveBeenCalled();
    http.verify();
  });

  it('ne recrée pas une salle si l’enregistrement de la galerie échoue et permet de réessayer', async () => {
    const close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [SalleEditDialog],
      providers: [provideHttpClient(), provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: { equipements: DATA.equipements } }, { provide: MatDialogRef, useValue: { close } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(SalleEditDialog);
    const el: HTMLElement = fixture.nativeElement;
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const set = (id: string, value: string) => {
      const field = el.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
      field.value = value;
      field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
    };
    set('edit-nom', 'Salle Orion');
    set('edit-capacite', '8');
    set('edit-type', 'SALLE_REUNION');
    el.querySelector<HTMLButtonElement>('[data-testid="edit-submit"]')!.click();
    fixture.detectChanges();

    const createReq = http.expectOne(`${API_BASE_URL}/gerant/salles`);
    const created = { ...SALLE, id: 20, nom: 'Salle Orion' };
    createReq.flush(created);
    http.expectOne(`${API_BASE_URL}/gerant/salles/20/photos`).flush(
      { message: 'Échec de l’enregistrement de la galerie' },
      { status: 500, statusText: 'Server Error' },
    );
    fixture.detectChanges();

    expect(close).not.toHaveBeenCalled();
    expect(el.textContent).toContain('Réessayez sans recréer la salle');
    el.querySelector<HTMLButtonElement>('[data-testid="edit-submit"]')!.click();
    fixture.detectChanges();

    http.expectNone(`${API_BASE_URL}/gerant/salles`);
    http.expectOne(`${API_BASE_URL}/gerant/salles/20`).flush(created);
    http.expectOne(`${API_BASE_URL}/gerant/salles/20/photos`).flush(created);
    expect(close).toHaveBeenCalledWith(created);
    http.verify();
  });
});
