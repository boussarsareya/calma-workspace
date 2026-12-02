import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  CreateReservationRequest,
  CreneauxValides,
  MesReservations,
  ReservationCreated,
  ReservationPreview,
  ValidationCreneau,
} from '../models/reservation.models';
import { DisponibilitesJour } from '../models/room-finder.models';
import { Salle } from '../models/salle.models';
import { API_BASE_URL } from './auth.service';

/** Réservations côté inscrit : réservation (US09) et suivi (US12). */
@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);

  /** Salles proposées à la réservation (actives uniquement). */
  listSallesReservables(): Observable<Salle[]> {
    return this.http.get<Salle[]>(`${API_BASE_URL}/salles`);
  }

  /** 201 confirmée ; 400 règle non respectée (fieldErrors) ; 409 créneau déjà pris. */
  create(request: CreateReservationRequest): Observable<ReservationCreated> {
    return this.http.post<ReservationCreated>(`${API_BASE_URL}/reservations`, request);
  }

  /** US08 : disponibilité de toutes les salles actives pour une date (frise de la recherche de salles). */
  disponibilites(date: string): Observable<DisponibilitesJour> {
    return this.http.get<DisponibilitesJour>(`${API_BASE_URL}/salles/disponibilites`, { params: new HttpParams().set('date', date) });
  }

  /** US13 : créneaux réservables et conformes aux règles (400 si participants > capacité). */
  creneauxValides(salleId: number, date: string, participants: number): Observable<CreneauxValides> {
    const params = new HttpParams().set('date', date).set('participants', participants);
    return this.http.get<CreneauxValides>(`${API_BASE_URL}/salles/${salleId}/creneaux-valides`, { params });
  }

  /** US13 : pré-validation du créneau choisi, sans réservation (200, sinon 400 / 409). */
  validateSlot(request: CreateReservationRequest): Observable<ValidationCreneau> {
    return this.http.post<ValidationCreneau>(`${API_BASE_URL}/reservations/validate-slot`, request);
  }

  /** US15 : récapitulatif complet et calcul du meilleur tarif, sans aucune création en base. */
  preview(request: CreateReservationRequest): Observable<ReservationPreview> {
    return this.http.post<ReservationPreview>(`${API_BASE_URL}/reservations/preview`, request);
  }

  /** US12 : mes réservations, déjà réparties et triées par le serveur. */
  mesReservations(): Observable<MesReservations> {
    return this.http.get<MesReservations>(`${API_BASE_URL}/reservations/me`);
  }
}
