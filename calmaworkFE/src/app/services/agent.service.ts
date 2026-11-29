import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Agent, CreateAgentRequest, UpdateAgentRequest } from '../models/agent.models';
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

  /** Modifie nom, prénom, email et rôle (400 / 404 / 409 si l'email est déjà pris). */
  update(id: number, request: UpdateAgentRequest): Observable<Agent> {
    return this.http.put<Agent>(`${this.url}/${id}`, request);
  }

  /** Active (true) ou désactive (false) un agent. */
  setActif(id: number, actif: boolean): Observable<Agent> {
    return this.http.patch<Agent>(`${this.url}/${id}`, { actif });
  }
}
