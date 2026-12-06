import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { SuiviAlerte, SuiviRapport } from '../models/suivi-rapport.models';
import { API_BASE_URL } from './auth.service';

/** Alertes du jour et rapports de période de l'agent de suivi. */
@Injectable({ providedIn: 'root' })
export class SuiviRapportService {
  private readonly http = inject(HttpClient);

  alertes(): Observable<SuiviAlerte[]> {
    return this.http.get<SuiviAlerte[]>(`${API_BASE_URL}/suivi/alertes`);
  }

  rapport(debut: string, fin: string): Observable<SuiviRapport> {
    const params = new HttpParams().set('debut', debut).set('fin', fin);
    return this.http.get<SuiviRapport>(`${API_BASE_URL}/suivi/rapports`, { params });
  }
}
