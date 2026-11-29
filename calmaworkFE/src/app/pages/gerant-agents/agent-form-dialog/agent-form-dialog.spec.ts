import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { vi } from 'vitest';

import { Agent } from '../../../models/agent.models';
import { API_BASE_URL } from '../../../services/auth.service';
import { AgentFormDialog, AgentFormDialogData } from './agent-form-dialog';

const URL = `${API_BASE_URL}/gerant/agents`;
const AGENT: Agent = { id: 7, nom: 'Dupont', prenom: 'Marie', email: 'marie@calma.tn', role: 'AGENT_SUIVI', actif: true, dateCreation: '2026-01-10T10:00:00' };

describe('AgentFormDialog', () => {
  let el: HTMLElement;
  let http: HttpTestingController;
  let detect: () => void;
  const close = vi.fn();

  async function create(data: AgentFormDialogData): Promise<void> {
    close.mockReset();
    await TestBed.configureTestingModule({
      imports: [AgentFormDialog],
      providers: [provideHttpClient(), provideHttpClientTesting(),
        { provide: MAT_DIALOG_DATA, useValue: data }, { provide: MatDialogRef, useValue: { close } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(AgentFormDialog);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    detect = () => fixture.detectChanges();
    detect();
  }

  const set = (id: string, v: string) => {
    const input = el.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = v;
    input.dispatchEvent(new Event('input'));
  };
  const submit = () => {
    el.querySelector<HTMLButtonElement>('[data-testid="agent-submit"]')!.click();
    detect();
  };

  afterEach(() => http.verify());

  it('création : champs obligatoires, aucune requête si invalide', async () => {
    await create({});
    submit();
    expect(el.querySelector('[data-testid="nom-error"]')?.textContent).toContain('Le nom est obligatoire');
    expect(el.querySelector('[data-testid="motDePasse-error"]')?.textContent).toContain('obligatoire');
    expect(el.querySelector('[data-testid="role-error"]')?.textContent).toContain('Veuillez choisir un rôle');
    http.expectNone(URL);
  });

  it('création : POST avec mot de passe temporaire et rôle choisi, puis fermeture avec l\'agent', async () => {
    await create({});
    set('nom', 'Bernard');
    set('prenom', 'Sophie');
    set('email', 'sophie@calma.tn');
    set('motDePasse', 'temporaire123');
    el.querySelector<HTMLInputElement>('[data-testid="role-AGENT_PAIEMENT"]')!.click();
    submit();

    const req = http.expectOne(URL);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nom: 'Bernard', prenom: 'Sophie', email: 'sophie@calma.tn', role: 'AGENT_PAIEMENT', motDePasse: 'temporaire123' });
    req.flush({ ...AGENT, id: 8 });
    expect(close).toHaveBeenCalled();
  });

  it('afficher / masquer le mot de passe', async () => {
    await create({});
    const input = el.querySelector<HTMLInputElement>('#motDePasse')!;
    expect(input.type).toBe('password');
    el.querySelector<HTMLButtonElement>('[aria-label="Afficher le mot de passe"]')!.click();
    detect();
    expect(input.type).toBe('text');
  });

  it('modification : pré-rempli, sans mot de passe, PUT des informations', async () => {
    await create({ agent: AGENT });
    expect(el.querySelector<HTMLInputElement>('#nom')!.value).toBe('Dupont');
    expect(el.querySelector('#motDePasse')).toBeNull();
    set('email', 'm.dupont@calma.tn');
    submit();

    const req = http.expectOne(`${URL}/7`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ nom: 'Dupont', prenom: 'Marie', email: 'm.dupont@calma.tn', role: 'AGENT_SUIVI' });
    req.flush({ ...AGENT, email: 'm.dupont@calma.tn' });
    expect(close).toHaveBeenCalledWith(expect.objectContaining({ email: 'm.dupont@calma.tn' }));
  });

  it('409 : email déjà utilisé affiché sous le champ, le panneau reste ouvert', async () => {
    await create({ agent: AGENT });
    submit();
    http.expectOne(`${URL}/7`).flush(
      { status: 409, message: 'Un compte existe déjà', fieldErrors: [{ field: 'email', message: 'Cet email est déjà utilisé' }] },
      { status: 409, statusText: 'Conflict' },
    );
    detect();
    expect(el.querySelector('[data-testid="email-error"]')?.textContent).toContain('Cet email est déjà utilisé');
    expect(close).not.toHaveBeenCalled();
  });
});
