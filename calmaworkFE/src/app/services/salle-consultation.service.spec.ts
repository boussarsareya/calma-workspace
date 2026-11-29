import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from './auth.service';
import { SalleConsultationService } from './salle-consultation.service';

describe('SalleConsultationService', () => {
  let service: SalleConsultationService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SalleConsultationService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listSalles : GET /salles (API de consultation, pas /gerant)', () => {
    let result: unknown;
    service.listSalles().subscribe((r) => (result = r));

    const req = http.expectOne(`${API_BASE_URL}/salles`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, nom: 'Salle Atlas' }]);

    expect(result).toHaveLength(1);
  });

  it('getSalle : GET /salles/{id}', () => {
    let result: { nom: string } | undefined;
    service.getSalle(7).subscribe((r) => (result = r));

    const req = http.expectOne(`${API_BASE_URL}/salles/7`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 7, nom: 'Salle Atlas' });

    expect(result?.nom).toBe('Salle Atlas');
  });
});
