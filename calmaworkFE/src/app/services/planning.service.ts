import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Planning, PlanningCriteres } from '../models/planning.models';
import { API_BASE_URL } from './auth.service';

/** Planning du jour des salles (US08, calendrier des disponibilités) : GET /api/salles/planning. */
@Injectable({ providedIn: 'root' })
export class PlanningService {
  private readonly http = inject(HttpClient);

  /** 400 par champ si la date est passée ou invalide ; les salles trop petites sont exclues par le serveur. */
  getPlanning(criteres: PlanningCriteres): Observable<Planning> {
    let params = new HttpParams().set('date', criteres.date);
    if (criteres.nombrePersonnes) {
      params = params.set('nombrePersonnes', criteres.nombrePersonnes);
    }
    if (criteres.type) {
      params = params.set('type', criteres.type);
    }
    return this.http.get<Planning>(`${API_BASE_URL}/salles/planning`, { params });
  }
}
