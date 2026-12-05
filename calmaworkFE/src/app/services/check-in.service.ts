import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { CheckInDashboard, CheckInScan } from '../models/check-in.models';
import { API_BASE_URL } from './auth.service';

@Injectable({ providedIn: 'root' })
export class CheckInService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_BASE_URL}/suivi/check-ins`;

  dashboard(date: string, salleId?: number, recherche?: string): Observable<CheckInDashboard> {
    let params = new HttpParams().set('date', date);
    if (salleId) params = params.set('salleId', salleId);
    if (recherche?.trim()) params = params.set('recherche', recherche.trim());
    return this.http.get<CheckInDashboard>(this.baseUrl, { params });
  }

  scan(token: string): Observable<CheckInScan> {
    return this.http.post<CheckInScan>(`${this.baseUrl}/scan`, { token });
  }

  confirmer(token: string): Observable<CheckInScan> {
    return this.http.post<CheckInScan>(`${this.baseUrl}/confirm`, { token });
  }
}
