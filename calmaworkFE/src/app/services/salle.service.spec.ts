import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CreateSalleRequest } from '../models/salle.models';
import { API_BASE_URL } from './auth.service';
import { SalleService } from './salle.service';

describe('SalleService', () => {
  let service: SalleService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SalleService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('listSalles : GET /gerant/salles', () => {
    let result: unknown;
    service.listSalles().subscribe((r) => (result = r));

    const req = http.expectOne(`${API_BASE_URL}/gerant/salles`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, nom: 'Salle Atlas' }]);

    expect(result).toHaveLength(1);
  });

  it('createSalle : POST /gerant/salles avec le corps de la demande', () => {
    const body: CreateSalleRequest = {
      nom: 'Salle Atlas',
      capacite: 12,
      type: 'SALLE_REUNION',
      equipementIds: [1, 4],
      nouveauxEquipements: ['Visioconférence'],
    };
    service.createSalle(body).subscribe();

    const req = http.expectOne(`${API_BASE_URL}/gerant/salles`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ id: 1, ...body, actif: true });
  });

  it('listEquipements : GET /gerant/equipements', () => {
    service.listEquipements().subscribe();

    const req = http.expectOne(`${API_BASE_URL}/gerant/equipements`);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, nom: 'Wi-Fi' }]);
  });
});
