import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { Agent } from '../../models/agent.models';
import { API_BASE_URL } from '../../services/auth.service';
import { ConfirmDialogService } from '../../services/confirm-dialog.service';
import { NotificationService } from '../../services/notification.service';
import { AgentFormDialog } from './agent-form-dialog/agent-form-dialog';
import { GerantAgents } from './gerant-agents';

const URL = `${API_BASE_URL}/gerant/agents`;

function agent(id: number, prenom: string, nom: string, role: Agent['role'], actif = true, date = `2026-01-${10 + id}T10:00:00`): Agent {
  return { id, nom, prenom, email: `${prenom.toLowerCase()}@calma.tn`, role, actif, dateCreation: date };
}

const AGENTS: Agent[] = [
  agent(1, 'Marie', 'Dupont', 'AGENT_SUIVI'),
  agent(2, 'Thomas', 'Martin', 'AGENT_PAIEMENT'),
  agent(3, 'Lucas', 'Petit', 'AGENT_SUIVI', false),
];

describe('GerantAgents', () => {
  let fixture: ComponentFixture<GerantAgents>;
  let el: HTMLElement;
  let http: HttpTestingController;
  const notifications = { success: vi.fn(), error: vi.fn() };
  const confirm = vi.fn();
  const dialogOpen = vi.fn();

  const rows = () => el.querySelectorAll('[data-testid="agents-list"] .row');
  const text = (id: string) => el.querySelector(`[data-testid="${id}"]`)?.textContent?.trim();
  const change = (id: string, value: string, event = 'change') => {
    const field = el.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-testid="${id}"]`)!;
    field.value = value;
    field.dispatchEvent(new Event(event));
    fixture.detectChanges();
  };

  async function create(list: Agent[] = AGENTS): Promise<void> {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [GerantAgents],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: NotificationService, useValue: notifications },
        { provide: ConfirmDialogService, useValue: { confirm } },
        { provide: MatDialog, useValue: { open: dialogOpen } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(GerantAgents);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(URL).flush(list);
    fixture.detectChanges();
  }

  afterEach(() => http?.verify());

  it('affiche l\'équipe (initiales, nom, email, rôle, statut, date) et les statistiques réelles', async () => {
    await create();
    expect(rows()).toHaveLength(3);
    expect(rows()[0].textContent).toContain('Lucas Petit'); // plus récent d'abord
    expect(rows()[0].textContent).toContain('LP');
    expect(text('state-3')).toContain('Désactivé');
    expect(text('state-1')).toContain('Actif');
    const stats = el.querySelectorAll('app-stat-card');
    expect(stats[0].textContent).toContain('Agents au total : 3');
    expect(stats[1].textContent).toContain('Agents actifs : 2');
    expect(stats[2].textContent).toContain('Agents désactivés : 1');
    expect(text('role-split')).toContain('Agents de suivi');
    expect(text('range')).toBe('Affichage de 1 à 3 sur 3 agents');
  });

  it('recherche par nom ou email, filtres rôle et statut, tri alphabétique', async () => {
    await create();
    change('agent-search', 'thomas', 'input');
    expect(rows()).toHaveLength(1);
    change('agent-search', '', 'input');

    change('role-filter', 'AGENT_SUIVI');
    expect(rows()).toHaveLength(2);
    change('statut-filter', 'INACTIF');
    expect(rows()).toHaveLength(1);
    expect(rows()[0].textContent).toContain('Lucas Petit');
    change('role-filter', 'TOUS');
    change('statut-filter', 'TOUS');

    change('tri', 'NOM_ASC');
    expect(Array.from(rows()).map((r) => r.querySelector('strong')?.textContent)).toEqual(['Marie Dupont', 'Thomas Martin', 'Lucas Petit']);
  });

  it('aucun résultat : message et réinitialisation des filtres', async () => {
    await create();
    change('agent-search', 'inconnu', 'input');
    expect(el.textContent).toContain('Aucun agent ne correspond');
    el.querySelector<HTMLButtonElement>('.empty--small button')!.click();
    fixture.detectChanges();
    expect(rows()).toHaveLength(3);
  });

  it('pagination : 8 agents par page', async () => {
    await create(Array.from({ length: 10 }, (_, i) => agent(i + 1, `Prenom${i}`, `Nom${i}`, 'AGENT_SUIVI')));
    expect(rows()).toHaveLength(8);
    el.querySelector<HTMLButtonElement>('[aria-label="Page suivante"]')!.click();
    fixture.detectChanges();
    expect(rows()).toHaveLength(2);
    expect(text('range')).toBe('Affichage de 9 à 10 sur 10 agents');
  });

  it('« Nouvel agent » ouvre le panneau ; après création, la liste est rechargée et un message s\'affiche', async () => {
    await create();
    const created = agent(4, 'Sophie', 'Bernard', 'AGENT_PAIEMENT');
    dialogOpen.mockReturnValue({ afterClosed: () => of(created) });

    el.querySelector<HTMLButtonElement>('[data-testid="new-agent"]')!.click();
    expect(dialogOpen).toHaveBeenCalledWith(AgentFormDialog, expect.objectContaining({ data: { agent: undefined }, panelClass: 'calma-drawer' }));
    http.expectOne(URL).flush([...AGENTS, created]);
    fixture.detectChanges();

    expect(rows()).toHaveLength(4);
    expect(notifications.success).toHaveBeenCalledWith('Le compte de Sophie Bernard a été créé.');
  });

  it('« Modifier » ouvre le panneau avec l\'agent', async () => {
    await create();
    dialogOpen.mockReturnValue({ afterClosed: () => of(undefined) });
    el.querySelector<HTMLButtonElement>('[data-testid="edit-1"]')!.click();
    expect(dialogOpen).toHaveBeenCalledWith(AgentFormDialog, expect.objectContaining({ data: { agent: AGENTS[0] } }));
  });

  it('désactivation : confirmation puis PATCH ; réactivation sans confirmation', async () => {
    await create();
    confirm.mockReturnValue(of(true));
    el.querySelector<HTMLButtonElement>('[data-testid="toggle-1"]')!.click();
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ confirmLabel: 'Désactiver', destructive: true }));
    const req = http.expectOne(`${URL}/1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ actif: false });
    req.flush({ ...AGENTS[0], actif: false });
    fixture.detectChanges();
    expect(text('state-1')).toContain('Désactivé');

    confirm.mockClear();
    el.querySelector<HTMLButtonElement>('[data-testid="toggle-3"]')!.click();
    expect(confirm).not.toHaveBeenCalled();
    http.expectOne(`${URL}/3`).flush({ ...AGENTS[2], actif: true });
  });

  it('désactivation annulée : aucune requête', async () => {
    await create();
    confirm.mockReturnValue(of(false));
    el.querySelector<HTMLButtonElement>('[data-testid="toggle-1"]')!.click();
    http.expectNone(`${URL}/1`);
  });

  it('aucun agent : état vide illustré avec bouton de création', async () => {
    await create([]);
    expect(el.querySelector('[data-testid="empty"]')?.textContent).toContain('Aucun agent pour le moment');
  });

  it('erreur de chargement : message et Réessayer', async () => {
    vi.clearAllMocks();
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
  });
});
