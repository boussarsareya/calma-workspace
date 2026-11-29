import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Dashboard, Periode } from '../models/dashboard.models';
import { API_BASE_URL } from './auth.service';

/** Statistiques du tableau de bord du gérant (GET /api/gerant/dashboard). */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  get(periode: Periode = '7J'): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${API_BASE_URL}/gerant/dashboard`, { params: new HttpParams().set('periode', periode) });
  }
}
