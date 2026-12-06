import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { SalleOccupation, SallePlanning } from '../models/planning.models';
import { API_BASE_URL } from './auth.service';

/** US18 : planning du jour par salle. */
@Injectable({ providedIn: 'root' })
export class PlanningService {
  private readonly http = inject(HttpClient);

  planningDuJour(date: string): Observable<SallePlanning[]> {
    return this.http.get<SallePlanning[]>(`${API_BASE_URL}/planning/jour`, {
      params: { date },
    });
  }

  /** US19 : occupation actuelle de toutes les salles actives. */
  occupationActuelle(): Observable<SalleOccupation[]> {
    return this.http.get<SalleOccupation[]>(`${API_BASE_URL}/salles/occupation-actuelle`);
  }
}
