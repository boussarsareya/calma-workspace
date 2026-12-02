import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { ReservationSupervision } from '../models/reservation-supervision.models';
import { API_BASE_URL } from './auth.service';

export interface ReservationSupervisionFilters {
  date?: string;
  salleId?: number;
  inscrit?: string;
}

@Injectable({ providedIn: 'root' })
export class ReservationSupervisionService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE_URL}/admin/reservations`;

  rechercher(filters: ReservationSupervisionFilters = {}): Observable<ReservationSupervision[]> {
    let params = new HttpParams();
    if (filters.date) params = params.set('date', filters.date);
    if (filters.salleId) params = params.set('salleId', filters.salleId);
    if (filters.inscrit?.trim()) params = params.set('inscrit', filters.inscrit.trim());
    return this.http.get<ReservationSupervision[]>(this.base, { params });
  }

  obtenir(id: number): Observable<ReservationSupervision> {
    return this.http.get<ReservationSupervision>(`${this.base}/${id}`);
  }
}
