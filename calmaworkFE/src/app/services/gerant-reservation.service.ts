import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { GerantReservation } from '../models/gerant-reservation.models';
import { API_BASE_URL } from './auth.service';

/** Consultation de toutes les réservations par le gérant (GET /api/gerant/reservations). */
@Injectable({ providedIn: 'root' })
export class GerantReservationService {
  private readonly http = inject(HttpClient);

  list(): Observable<GerantReservation[]> {
    return this.http.get<GerantReservation[]>(`${API_BASE_URL}/gerant/reservations`);
  }
}
