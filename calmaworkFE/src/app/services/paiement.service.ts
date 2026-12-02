import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { CreatePaiementRequest, PaiementCreated, RecuPaiement, ReservationPaiement } from '../models/paiement.models';
import { API_BASE_URL } from './auth.service';

/** API d'encaissement et suivi des paiements pour l'agent de paiement (US16). */
@Injectable({ providedIn: 'root' })
export class PaiementService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE_URL}/paiements`;
  private readonly reservationsBase = `${API_BASE_URL}/reservations`;

  /** Réservations à encaisser et historique des paiements enregistrés. */
  listerReservations(): Observable<ReservationPaiement[]> {
    return this.http.get<ReservationPaiement[]>(`${this.base}/reservations`);
  }

  /** Réservations en attente sans paiement associé, triées chronologiquement (US20). */
  listerReservationsImpayees(): Observable<ReservationPaiement[]> {
    return this.http.get<ReservationPaiement[]>(`${this.reservationsBase}/impayees`);
  }

  /** Enregistre un paiement (espèces ou carte) et passe la réservation à PAYE (201 Created). */
  enregistrer(request: CreatePaiementRequest): Observable<PaiementCreated> {
    return this.http.post<PaiementCreated>(this.base, request);
  }

  /** Récupère le reçu structuré d'un paiement confirmé. */
  obtenirRecu(paiementId: number): Observable<RecuPaiement> {
    return this.http.get<RecuPaiement>(`${this.base}/${paiementId}/recu`);
  }
}
