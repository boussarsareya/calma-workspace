import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { formatDuree, toMinutes } from '../models/regle-reservation.models';
import { API_BASE_URL } from './auth.service';
import { RegleReservationService } from './regle-reservation.service';

describe('RegleReservationService', () => {
  let service: RegleReservationService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(RegleReservationService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('list : GET /regles-reservation', () => {
    service.list().subscribe();

    const req = http.expectOne(`${API_BASE_URL}/regles-reservation`);
    expect(req.request.method).toBe('GET');
    req.flush([]);
  });

  it('save : PUT /regles-reservation/{typeSalle}', () => {
    const body = { heureOuverture: '08:00', heureFermeture: '20:00', dureeMaxMinutes: 240, tempsBattementMinutes: 15 };
    service.save('SALLE_REUNION', body).subscribe();

    const req = http.expectOne(`${API_BASE_URL}/regles-reservation/SALLE_REUNION`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush({ typeSalle: 'SALLE_REUNION', ...body, parDefaut: false });
  });
});

describe('helpers des règles', () => {
  it('toMinutes', () => {
    expect(toMinutes('08:30')).toBe(510);
    expect(toMinutes('24:00')).toBeNull();
    expect(toMinutes('')).toBeNull();
  });

  it('formatDuree', () => {
    expect(formatDuree(45)).toBe('45 min');
    expect(formatDuree(240)).toBe('4 h');
    expect(formatDuree(90)).toBe('1 h 30');
  });
});
