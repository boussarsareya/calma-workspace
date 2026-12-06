import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  AutorisationHistorique,
  AutorisationInfo,
  DecisionAutorisationRequest,
  ParentDemande,
} from '../models/autorisation.models';
import { API_BASE_URL } from './auth.service';

/** US2 : autorisation parentale. Décision via jeton (public, sans compte) ; historique en lecture seule. */
@Injectable({ providedIn: 'root' })
export class AutorisationService {
  private readonly http = inject(HttpClient);

  /** Charge les informations de la demande d'autorisation identifiée par le jeton. */
  getParToken(token: string): Observable<AutorisationInfo> {
    return this.http.get<AutorisationInfo>(`${API_BASE_URL}/autorisations/public/${token}`);
  }

  /** Soumet la décision parentale (APPROUVEE ou REFUSEE). */
  prendreDecision(token: string, request: DecisionAutorisationRequest): Observable<AutorisationInfo> {
    return this.http.patch<AutorisationInfo>(`${API_BASE_URL}/autorisations/public/${token}/decision`, request);
  }

  /** Historique des demandes de l'élève connecté. */
  historiqueEleve(): Observable<AutorisationHistorique[]> {
    return this.http.get<AutorisationHistorique[]>(`${API_BASE_URL}/reservations/autorisations`);
  }

  /** Historique de toutes les demandes (gérant, consultation uniquement). */
  historiqueGerant(): Observable<AutorisationHistorique[]> {
    return this.http.get<AutorisationHistorique[]>(`${API_BASE_URL}/gerant/autorisations`);
  }

  /** Profil parental : réservations des enfants et demandes d'autorisation du parent connecté. */
  reservationsDesEnfants(): Observable<ParentDemande[]> {
    return this.http.get<ParentDemande[]>(`${API_BASE_URL}/parent/reservations`);
  }

  /** Décision prise depuis le profil parental (compte PARENT connecté). */
  decisionParent(id: number, request: DecisionAutorisationRequest): Observable<ParentDemande> {
    return this.http.patch<ParentDemande>(`${API_BASE_URL}/parent/autorisations/${id}/decision`, request);
  }
}
