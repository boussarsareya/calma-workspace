import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { RegleReservation, RegleReservationRequest } from '../models/regle-reservation.models';
import { TypeSalle } from '../models/salle.models';
import { API_BASE_URL } from './auth.service';

/** Règles de réservation par type de salle (US06). Lecture : tout utilisateur connecté ; écriture : gérant. */
@Injectable({ providedIn: 'root' })
export class RegleReservationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE_URL}/regles-reservation`;

  /** Une règle par type de salle (valeurs par défaut pour un type non paramétré). */
  list(): Observable<RegleReservation[]> {
    return this.http.get<RegleReservation[]>(this.base);
  }

  /** Règles d'un type de salle (valeurs par défaut s'il n'est pas paramétré). */
  get(typeSalle: TypeSalle): Observable<RegleReservation> {
    return this.http.get<RegleReservation>(`${this.base}/${typeSalle}`);
  }

  /** Crée ou met à jour les règles d'un type (400 si invalide). */
  save(typeSalle: TypeSalle, request: RegleReservationRequest): Observable<RegleReservation> {
    return this.http.put<RegleReservation>(`${this.base}/${typeSalle}`, request);
  }
}
