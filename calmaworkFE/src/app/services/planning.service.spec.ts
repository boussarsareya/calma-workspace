import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from './auth.service';
import { PlanningService } from './planning.service';

describe('PlanningService', () => {
  let service: PlanningService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PlanningService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('getPlanning : GET /salles/planning avec date, nombre de personnes et type', () => {
    service.getPlanning({ date: '2026-12-03', nombrePersonnes: 4, type: 'SALLE_REUNION' }).subscribe();

    const req = http.expectOne((r) => r.url === `${API_BASE_URL}/salles/planning`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('date')).toBe('2026-12-03');
    expect(req.request.params.get('nombrePersonnes')).toBe('4');
    expect(req.request.params.get('type')).toBe('SALLE_REUNION');
    req.flush({ date: '2026-12-03', plageAffichage: { debut: '08:00', fin: '20:00' }, salles: [] });
  });

  it('getPlanning : critères facultatifs absents non envoyés', () => {
    service.getPlanning({ date: '2026-12-03', nombrePersonnes: null, type: '' }).subscribe();

    const req = http.expectOne((r) => r.url === `${API_BASE_URL}/salles/planning`);
    expect(req.request.params.keys()).toEqual(['date']);
    req.flush({ date: '2026-12-03', plageAffichage: { debut: '08:00', fin: '20:00' }, salles: [] });
  });
});
