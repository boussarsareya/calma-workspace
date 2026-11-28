import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AgentService } from './agent.service';
import { API_BASE_URL } from './auth.service';

describe('AgentService', () => {
  let service: AgentService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(AgentService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('list : GET /gerant/agents', () => {
    let result: unknown;
    service.list().subscribe((r) => (result = r));

    const req = http.expectOne(`${API_BASE_URL}/gerant/agents`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, role: 'AGENT_SUIVI', actif: true }]);

    expect(result).toHaveLength(1);
  });

  it('create : POST /gerant/agents avec le corps de la demande', () => {
    const body = {
      nom: 'Trabelsi',
      prenom: 'Sami',
      email: 'sami@calma.tn',
      motDePasse: 'temporaire123',
      role: 'AGENT_SUIVI' as const,
    };
    service.create(body).subscribe();

    const req = http.expectOne(`${API_BASE_URL}/gerant/agents`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ id: 1, ...body, actif: true });
  });

  it('setActif : PATCH /gerant/agents/{id} avec { actif }', () => {
    service.setActif(5, false).subscribe();

    const req = http.expectOne(`${API_BASE_URL}/gerant/agents/5`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ actif: false });
    req.flush({ id: 5, actif: false });
  });
});
