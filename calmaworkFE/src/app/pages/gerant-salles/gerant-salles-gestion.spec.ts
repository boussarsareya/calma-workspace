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
  equipements: [{ id: 1, nom: 'Projecteur' }], actif: true, dateCreation: '2026-01-15T10:00:00',
};
const BRUME: Salle = {
  id: 11, nom: 'Salle Brume', capacite: 4, type: 'SALLE_INDIVIDUELLE', typeLibelle: 'Salle individuelle',
  equipements: [], actif: false, dateCreation: '2026-01-14T10:00:00',
};

/** US05 : modification, activation / désactivation et suppression depuis la liste des salles. */
describe('GerantSalles - gestion (US05)', () => {
  let fixture: ComponentFixture<GerantSalles>;
  let el: HTMLElement;
  let http: HttpTestingController;
  const notifications = { success: vi.fn(), error: vi.fn() };
  const confirm = vi.fn();
  const dialogOpen = vi.fn();

  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();
  const rows = () => el.querySelectorAll('[data-testid="salles-table"] tr.mat-mdc-row');
  const click = (selector: string) => {
    el.querySelector<HTMLElement>(selector)!.click();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.clearAllMocks();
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
    http.expectOne(SALLES_URL).flush([ATLAS, BRUME]);
    http.expectOne(EQUIPEMENTS_URL).flush(EQUIPEMENTS);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('affiche toutes les salles avec un badge Active / Désactivée et les actions', () => {
    expect(rows()).toHaveLength(2);
    expect(text('state-10')).toContain('Active');
    expect(text('state-11')).toContain('Désactivée');
    expect(el.querySelector('[data-testid="edit-10"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="delete-10"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="toggle-10"]')).not.toBeNull();
  });

  // ------------------------------------------------------------------ modification

  it('Modifier : ouvre la modale avec la salle et le catalogue, puis remplace la ligne', () => {
    const updated: Salle = { ...ATLAS, nom: 'Salle Orion', capacite: 20 };
    dialogOpen.mockReturnValue({ afterClosed: () => of(updated) });

    click('[data-testid="edit-10"]');

    expect(dialogOpen).toHaveBeenCalledWith(SalleEditDialog, expect.objectContaining({
      data: { salle: ATLAS, equipements: EQUIPEMENTS },
    }));
    http.expectOne(EQUIPEMENTS_URL).flush(EQUIPEMENTS); // catalogue rechargé
    fixture.detectChanges();
    expect(rows()[0].textContent).toContain('Salle Orion');
    expect(rows()[0].textContent).toContain('20');
    expect(notifications.success).toHaveBeenCalledWith('La salle « Salle Orion » a été modifiée.');
  });

  it('Modifier puis Annuler : rien ne change', () => {
    dialogOpen.mockReturnValue({ afterClosed: () => of(undefined) });

    click('[data-testid="edit-10"]');

    expect(rows()[0].textContent).toContain('Salle Atlas');
    expect(notifications.success).not.toHaveBeenCalled();
  });

  // ------------------------------------------------------------------ activation / désactivation

  it('Switch : désactive immédiatement (PATCH /status) et met à jour le badge', () => {
    click('[data-testid="toggle-10"] button');

    const req = http.expectOne(`${SALLES_URL}/10/status`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ actif: false });
    req.flush({ ...ATLAS, actif: false });
    fixture.detectChanges();

    expect(text('state-10')).toContain('Désactivée');
    expect(confirm).not.toHaveBeenCalled();
    expect(notifications.success).toHaveBeenCalledWith(expect.stringContaining('est désactivée'));
  });

  it('Switch : réactive une salle désactivée', () => {
    click('[data-testid="toggle-11"] button');

    const req = http.expectOne(`${SALLES_URL}/11/status`);
    expect(req.request.body).toEqual({ actif: true });
    req.flush({ ...BRUME, actif: true });
    fixture.detectChanges();

    expect(text('state-11')).toContain('Active');
  });

  it('Switch : en cas d\'erreur, le statut reste inchangé et une erreur est notifiée', () => {
    click('[data-testid="toggle-10"] button');
    http.expectOne(`${SALLES_URL}/10/status`).flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(text('state-10')).toContain('Active');
    expect(el.querySelector<HTMLButtonElement>('[data-testid="toggle-10"] button')!.getAttribute('aria-checked')).toBe('true');
    expect(notifications.error).toHaveBeenCalled();
  });

  // ------------------------------------------------------------------ suppression

  it('Supprimer : demande confirmation ; si annulé, aucune requête', () => {
    confirm.mockReturnValue(of(false));

    click('[data-testid="delete-10"]');

    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ confirmLabel: 'Supprimer', destructive: true }));
    http.expectNone(`${SALLES_URL}/10`);
    expect(rows()).toHaveLength(2);
  });

  it('Supprimer confirmé : DELETE puis la ligne disparaît', () => {
    confirm.mockReturnValue(of(true));

    click('[data-testid="delete-10"]');

    const req = http.expectOne(`${SALLES_URL}/10`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(rows()).toHaveLength(1);
    expect(notifications.success).toHaveBeenCalledWith('La salle « Salle Atlas » a été supprimée.');
  });

  it('Suppression refusée (409) : affiche le message du serveur et propose de désactiver la salle', () => {
    const message = 'Impossible de supprimer la salle « Salle Atlas » : 2 réservation(s) y sont liées. Désactivez-la plutôt.';
    confirm.mockReturnValueOnce(of(true)).mockReturnValueOnce(of(true));

    click('[data-testid="delete-10"]');
    http.expectOne(`${SALLES_URL}/10`).flush({ status: 409, message, fieldErrors: [] }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(confirm).toHaveBeenLastCalledWith(expect.objectContaining({
      title: 'Suppression impossible', message, confirmLabel: 'Désactiver la salle',
    }));
    const req = http.expectOne(`${SALLES_URL}/10/status`);
    expect(req.request.body).toEqual({ actif: false });
    req.flush({ ...ATLAS, actif: false });
    fixture.detectChanges();

    expect(rows()).toHaveLength(2); // la salle n'a pas été supprimée
    expect(text('state-10')).toContain('Désactivée');
  });

  it('Suppression refusée (409) d\'une salle déjà désactivée : message d\'erreur seulement', () => {
    confirm.mockReturnValue(of(true));

    click('[data-testid="delete-11"]');
    http.expectOne(`${SALLES_URL}/11`).flush(
      { status: 409, message: 'Des réservations sont liées', fieldErrors: [] }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(notifications.error).toHaveBeenCalledWith('Des réservations sont liées');
    expect(rows()).toHaveLength(2);
  });
});
