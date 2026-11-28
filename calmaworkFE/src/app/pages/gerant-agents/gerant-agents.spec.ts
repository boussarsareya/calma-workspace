import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { Agent } from '../../models/agent.models';
import { API_BASE_URL } from '../../services/auth.service';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { NotificationService } from '../../services/notification.service';
import { GerantAgents } from './gerant-agents';

const URL = `${API_BASE_URL}/gerant/agents`;

const AGENT_SUIVI: Agent = {
  id: 1, nom: 'Trabelsi', prenom: 'Sami', email: 'sami@calma.tn',
  role: 'AGENT_SUIVI', actif: true, dateCreation: '2026-01-15T10:00:00',
};
const AGENT_PAIEMENT: Agent = { ...AGENT_SUIVI, id: 2, nom: 'Ben Ali', prenom: 'Lina', email: 'lina@calma.tn', role: 'AGENT_PAIEMENT', actif: false };

describe('GerantAgents', () => {
  let fixture: ComponentFixture<GerantAgents>;
  let el: HTMLElement;
  let http: HttpTestingController;
  const confirm = vi.fn();
  const notifications = { success: vi.fn(), error: vi.fn() };

  const text = (testId: string) => el.querySelector(`[data-testid="${testId}"]`)?.textContent?.trim();
  const input = (id: string) => el.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;

  function setValue(id: string, value: string): void {
    const field = input(id);
    field.value = value;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  function fillValidForm(role = 'AGENT_SUIVI'): void {
    setValue('nom', 'Trabelsi');
    setValue('prenom', 'Sami');
    setValue('email', 'sami@calma.tn');
    setValue('motDePasse', 'temporaire123');
    setValue('role', role);
  }

  async function submit(): Promise<void> {
    el.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function create(initialAgents: Agent[] = [AGENT_SUIVI, AGENT_PAIEMENT]): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [GerantAgents],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ConfirmDialogService, useValue: { confirm } },
        { provide: NotificationService, useValue: notifications },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(GerantAgents);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(URL).flush(initialAgents);
    fixture.detectChanges();
  }

  beforeEach(() => {
    confirm.mockReset();
    notifications.success.mockReset();
    notifications.error.mockReset();
  });

  afterEach(() => http?.verify());

  it('affiche la liste des agents avec leur état actif ou inactif (icône + texte)', async () => {
    await create();

    expect(el.querySelectorAll('[data-testid="agents-table"] tr.mat-mdc-row')).toHaveLength(2);
    expect(text('state-1')).toContain('Actif');
    expect(text('state-2')).toContain('Inactif');
    expect(text('toggle-1')).toBe('Désactiver');
    expect(text('toggle-2')).toBe('Activer');
  });

  it('liste vide : affiche un état vide', async () => {
    await create([]);

    expect(el.textContent).toContain('Aucun agent');
  });

  it('propose uniquement les rôles agent de suivi et agent de paiement', async () => {
    await create();

    const options = Array.from(input('role').querySelectorAll('option')).map((o) => o.getAttribute('value'));
    expect(options).toEqual(['', 'AGENT_SUIVI', 'AGENT_PAIEMENT']);
  });

  it('valide le formulaire côté client sans appeler le serveur', async () => {
    await create();
    setValue('email', 'pas-un-email');
    setValue('motDePasse', 'court');
    await submit();

    expect(text('nom-error')).toBe('Le nom est obligatoire.');
    expect(text('email-error')).toBe('L\'email n\'est pas valide.');
    expect(text('motDePasse-error')).toBe('Le mot de passe doit contenir entre 8 et 72 caractères.');
    expect(text('role-error')).toBe('Veuillez choisir un rôle.');
    http.expectNone(URL);
  });

  it('CA1 : crée un agent, l\'ajoute en tête de liste, notifie et vide le formulaire', async () => {
    await create([AGENT_PAIEMENT]);
    fillValidForm('AGENT_SUIVI');
    await submit();

    const req = http.expectOne(URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nom: 'Trabelsi', prenom: 'Sami', email: 'sami@calma.tn', motDePasse: 'temporaire123', role: 'AGENT_SUIVI',
    });
    req.flush(AGENT_SUIVI);
    fixture.detectChanges();

    const rows = el.querySelectorAll('[data-testid="agents-table"] tr.mat-mdc-row');
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('Sami Trabelsi');
    expect(notifications.success).toHaveBeenCalledWith(expect.stringContaining('Sami Trabelsi'));
    expect(input('nom').value).toBe('');
    expect(input('role').value).toBe('');
    // Formulaire remis à zéro : aucun message d'erreur affiché sur les champs vides
    expect(text('nom-error')).toBeUndefined();
    expect(text('email-error')).toBeUndefined();
  });

  it('409 : affiche « email déjà utilisé » sous le champ email et garde la liste', async () => {
    await create();
    fillValidForm();
    await submit();

    http.expectOne(URL).flush(
      { status: 409, message: 'Un compte existe déjà', fieldErrors: [{ field: 'email', message: 'Cet email est déjà utilisé' }] },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(text('email-error')).toBe('Cet email est déjà utilisé');
    expect(el.querySelectorAll('[data-testid="agents-table"] tr.mat-mdc-row')).toHaveLength(2);
    expect(notifications.success).not.toHaveBeenCalled();
  });

  it('400 : affiche l\'erreur du serveur sous le champ concerné', async () => {
    await create();
    fillValidForm();
    await submit();

    http.expectOne(URL).flush(
      { status: 400, message: 'Des champs sont invalides', fieldErrors: [{ field: 'role', message: 'Le rôle doit être AGENT_SUIVI ou AGENT_PAIEMENT' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(text('role-error')).toBe('Le rôle doit être AGENT_SUIVI ou AGENT_PAIEMENT');
  });

  it('désactiver demande une confirmation, puis envoie PATCH { actif: false }', async () => {
    await create();
    confirm.mockReturnValue(of(true));

    el.querySelector<HTMLButtonElement>('[data-testid="toggle-1"]')!.click();

    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ destructive: true }));
    const req = http.expectOne(`${URL}/1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ actif: false });
    req.flush({ ...AGENT_SUIVI, actif: false });
    fixture.detectChanges();

    expect(text('state-1')).toContain('Inactif');
    expect(text('toggle-1')).toBe('Activer');
  });

  it('désactiver annulé : aucun appel au serveur', async () => {
    await create();
    confirm.mockReturnValue(of(false));

    el.querySelector<HTMLButtonElement>('[data-testid="toggle-1"]')!.click();

    http.expectNone(`${URL}/1`);
    expect(text('state-1')).toContain('Actif');
  });

  it('activer un agent inactif : sans confirmation, PATCH { actif: true }', async () => {
    await create();

    el.querySelector<HTMLButtonElement>('[data-testid="toggle-2"]')!.click();

    expect(confirm).not.toHaveBeenCalled();
    const req = http.expectOne(`${URL}/2`);
    expect(req.request.body).toEqual({ actif: true });
    req.flush({ ...AGENT_PAIEMENT, actif: true });
    fixture.detectChanges();

    expect(text('state-2')).toContain('Actif');
  });

  it('erreur de chargement : message et bouton Réessayer', async () => {
    await TestBed.configureTestingModule({
      imports: [GerantAgents],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(GerantAgents);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne(URL).flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(text('load-error')).toContain('Impossible de charger');
    expect(el.querySelector('.agents__retry')).not.toBeNull();
  });
});
