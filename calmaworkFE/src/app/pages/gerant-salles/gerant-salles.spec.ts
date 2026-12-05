import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { Equipement, Salle } from '../../models/salle.models';
import { API_BASE_URL } from '../../services/auth.service';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { NotificationService } from '../../services/notification.service';
import { GerantSalles } from './gerant-salles';
import { SalleEditDialog } from './salle-edit-dialog/salle-edit-dialog';

const SALLES_URL = `${API_BASE_URL}/gerant/salles`;
const EQUIPEMENTS_URL = `${API_BASE_URL}/gerant/equipements`;
const EQUIPEMENTS: Equipement[] = [{ id: 1, nom: 'Projecteur' }, { id: 2, nom: 'Wi-Fi' }];

const ATLAS: Salle = {
  id: 10, nom: 'Salle Atlas', capacite: 12, type: 'SALLE_REUNION', typeLibelle: 'Salle de réunion',
  equipements: [{ id: 1, nom: 'Projecteur' }, { id: 2, nom: 'Wi-Fi' }], actif: true, dateCreation: '2026-01-15T10:00:00', photos: [],
};
const BRUME: Salle = {
  id: 11, nom: 'Salle Brume', capacite: 4, type: 'SALLE_INDIVIDUELLE', typeLibelle: 'Salle individuelle',
  equipements: [], actif: false, dateCreation: '2026-01-14T10:00:00', photos: [],
};
const CEDRE: Salle = {
  id: 12, nom: 'Salle Cèdre', capacite: 30, type: 'SALLE_FORMATION_GROUPE', typeLibelle: 'Salle de formation de groupe',
  equipements: [{ id: 2, nom: 'Wi-Fi' }], actif: true, dateCreation: '2026-01-13T10:00:00', photos: [],
};

describe('GerantSalles', () => {
  let fixture: ComponentFixture<GerantSalles>;
  let el: HTMLElement;
  let http: HttpTestingController;
  const notifications = { success: vi.fn(), error: vi.fn() };
  const confirm = vi.fn();
  const dialogOpen = vi.fn();

  const cards = () => el.querySelectorAll('[data-testid="salles-grid"] .card');
  const names = () => Array.from(cards()).map((c) => c.querySelector('.card__name')?.textContent?.trim());
  const text = (id: string) => el.querySelector(`[data-testid="${id}"]`)?.textContent?.trim();
  const click = (id: string) => {
    el.querySelector<HTMLElement>(`[data-testid="${id}"]`)!.click();
    fixture.detectChanges();
  };
  const change = (id: string, value: string, event = 'change') => {
    const f = el.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-testid="${id}"]`)!;
    f.value = value;
    f.dispatchEvent(new Event(event));
    fixture.detectChanges();
  };

  async function create(salles: Salle[] = [ATLAS, BRUME, CEDRE]): Promise<void> {
    vi.clearAllMocks();
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [GerantSalles],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: NotificationService, useValue: notifications },
        { provide: ConfirmDialogService, useValue: { confirm } },
        { provide: MatDialog, useValue: { open: dialogOpen } },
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

  afterEach(() => http?.verify());

  it('galerie : nom, type, capacité, équipements, statut ; statistiques réelles', async () => {
    await create();
    expect(names()).toEqual(['Salle Atlas', 'Salle Brume', 'Salle Cèdre']);
    expect(cards()[0].textContent).toContain('Salle de réunion');
    expect(cards()[0].textContent).toContain('12 personnes');
    expect(cards()[0].textContent).toContain('Projecteur');
    expect(text('state-10')).toContain('Active');
    expect(text('state-11')).toContain('Désactivée');
    expect(cards()[1].textContent).toContain('Aucun équipement');

    const stats = el.querySelectorAll('app-stat-card');
    expect(stats[0].textContent).toContain('Salles au total : 3');
    expect(stats[1].textContent).toContain('Salles actives : 2');
    expect(stats[2].textContent).toContain('Salles désactivées : 1');
    expect(stats[3].textContent).toContain('Places disponibles : 42'); // 12 + 30, salles actives seulement
  });

  it('filtres : statut, type, capacité, équipement, recherche ; réinitialisation', async () => {
    await create();
    click('statut-ACTIVES');
    expect(names()).toEqual(['Salle Atlas', 'Salle Cèdre']);
    click('statut-TOUS');

    click('type-SALLE_INDIVIDUELLE');
    expect(names()).toEqual(['Salle Brume']);
    click('type-SALLE_INDIVIDUELLE');

    change('cap-filter', '20');
    expect(names()).toEqual(['Salle Cèdre']);
    change('cap-filter', '0');

    click('equip-1');
    expect(names()).toEqual(['Salle Atlas']);

    click('reset');
    change('salle-search', 'cedre', 'input'); // accents ignorés
    expect(names()).toEqual(['Salle Cèdre']);
  });

  it('tri par capacité et bascule en vue tableau', async () => {
    await create();
    change('tri', 'CAP_DESC');
    expect(names()).toEqual(['Salle Cèdre', 'Salle Atlas', 'Salle Brume']);

    click('vue-table');
    expect(el.querySelector('[data-testid="salles-grid"]')).toBeNull();
    expect(el.querySelectorAll('[data-testid="salles-table"] tbody tr')).toHaveLength(3);
  });

  it('« Ajouter une salle » ouvre le panneau ; après ajout, la liste est rechargée', async () => {
    await create();
    const created: Salle = { ...ATLAS, id: 20, nom: 'Salle Delta' };
    dialogOpen.mockReturnValue({ afterClosed: () => of(created) });

    click('new-salle');
    expect(dialogOpen).toHaveBeenCalledWith(SalleEditDialog, expect.objectContaining({ data: { salle: undefined, equipements: EQUIPEMENTS } }));
    http.expectOne(SALLES_URL).flush([ATLAS, BRUME, CEDRE, created]);
    http.expectOne(EQUIPEMENTS_URL).flush(EQUIPEMENTS);
    fixture.detectChanges();

    expect(cards()).toHaveLength(4);
    expect(notifications.success).toHaveBeenCalledWith('La salle « Salle Delta » a été ajoutée.');
  });

  it('« Modifier » ouvre le panneau avec la salle', async () => {
    await create();
    dialogOpen.mockReturnValue({ afterClosed: () => of(undefined) });
    click('edit-10');
    expect(dialogOpen).toHaveBeenCalledWith(SalleEditDialog, expect.objectContaining({ data: { salle: ATLAS, equipements: EQUIPEMENTS } }));
  });

  it('désactivation : confirmation puis PATCH /status ; réactivation sans confirmation', async () => {
    await create();
    confirm.mockReturnValue(of(true));
    click('toggle-10');
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ confirmLabel: 'Désactiver' }));
    const req = http.expectOne(`${SALLES_URL}/10/status`);
    expect(req.request.body).toEqual({ actif: false });
    req.flush({ ...ATLAS, actif: false });
    fixture.detectChanges();
    expect(text('state-10')).toContain('Désactivée');

    confirm.mockClear();
    click('toggle-11');
    expect(confirm).not.toHaveBeenCalled();
    http.expectOne(`${SALLES_URL}/11/status`).flush({ ...BRUME, actif: true });
  });

  it('suppression confirmée : DELETE puis la carte disparaît ; annulée : aucune requête', async () => {
    await create();
    confirm.mockReturnValue(of(false));
    click('delete-10');
    http.expectNone(`${SALLES_URL}/10`);

    confirm.mockReturnValue(of(true));
    click('delete-10');
    const req = http.expectOne(`${SALLES_URL}/10`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(names()).toEqual(['Salle Brume', 'Salle Cèdre']);
  });

  it('suppression refusée (409) : message du serveur et proposition de désactiver', async () => {
    await create();
    const message = 'Impossible de supprimer la salle « Salle Atlas » : 2 réservation(s) y sont liées.';
    confirm.mockReturnValue(of(true));
    click('delete-10');
    http.expectOne(`${SALLES_URL}/10`).flush({ status: 409, message, fieldErrors: [] }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(confirm).toHaveBeenLastCalledWith(expect.objectContaining({ title: 'Suppression impossible', message, confirmLabel: 'Désactiver la salle' }));
    http.expectOne(`${SALLES_URL}/10/status`).flush({ ...ATLAS, actif: false });
    fixture.detectChanges();
    expect(cards()).toHaveLength(3);
  });

  it('aucune salle : état vide illustré', async () => {
    await create([]);
    expect(text('empty')).toContain('Aucune salle pour le moment');
  });
});
