import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  EnregistrerPaiementRequest,
  PaiementHistorique,
  PaiementResponse,
  RecuData,
  ReservationAEncaisser,
  ReservationImpayee,
} from '../models/paiement.models';
import { API_BASE_URL } from './auth.service';

/** Paiements côté agent de paiement (US16 + US17). */
@Injectable({ providedIn: 'root' })
export class PaiementService {
  private readonly http = inject(HttpClient);

  /** Liste des réservations non annulées en attente de paiement. */
  aEncaisser(): Observable<ReservationAEncaisser[]> {
    return this.http.get<ReservationAEncaisser[]>(`${API_BASE_URL}/paiements/a-encaisser`);
  }

  /** US20 : réservations impayées enrichies (nom, email, profil) pour relance. */
  impayees(): Observable<ReservationImpayee[]> {
    return this.http.get<ReservationImpayee[]>(`${API_BASE_URL}/paiements/impayees`);
  }

  /** 201 avec le reçu ; 400 si déjà payée, annulée ou sans montant. */
  enregistrer(request: EnregistrerPaiementRequest): Observable<PaiementResponse> {
    return this.http.post<PaiementResponse>(`${API_BASE_URL}/paiements`, request);
  }

  /** US17 : données JSON complètes d'un reçu. */
  recu(id: number): Observable<RecuData> {
    return this.http.get<RecuData>(`${API_BASE_URL}/paiements/${id}/recu`);
  }

  /** US17 : reçu en PDF (Blob pour téléchargement). */
  recuPdf(id: number): Observable<Blob> {
    return this.http.get(`${API_BASE_URL}/paiements/${id}/recu/pdf`, { responseType: 'blob' });
  }

  /** US17 : historique de tous les paiements (ordre anti-chronologique). */
  historique(): Observable<PaiementHistorique[]> {
    return this.http.get<PaiementHistorique[]>(`${API_BASE_URL}/paiements/historique`);
  }

}
