import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { PlanningJour } from '../models/planning.models';
import { API_BASE_URL } from './auth.service';

/** Consultation du planning de salle par l'agent de suivi (US18). */
@Injectable({ providedIn: 'root' })
export class PlanningService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE_URL}/planning`;

  consulterJour(date: string): Observable<PlanningJour> {
    const params = new HttpParams().set('date', date);
    return this.http.get<PlanningJour>(`${this.base}/jour`, { params });
  }
}
