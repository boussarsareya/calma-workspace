import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Agent, CreateAgentRequest } from '../models/agent.models';
import { API_BASE_URL } from './auth.service';

/** Gestion des agents (API réservée au gérant : /api/gerant/agents). */
@Injectable({ providedIn: 'root' })
export class AgentService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE_URL}/gerant/agents`;

  list(): Observable<Agent[]> {
    return this.http.get<Agent[]>(this.url);
  }

  create(request: CreateAgentRequest): Observable<Agent> {
    return this.http.post<Agent>(this.url, request);
  }

  /** Active (true) ou désactive (false) un agent. */
  setActif(id: number, actif: boolean): Observable<Agent> {
    return this.http.patch<Agent>(`${this.url}/${id}`, { actif });
  }
}
