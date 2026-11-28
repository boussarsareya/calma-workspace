import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { CreateSalleRequest, Equipement, Salle } from '../models/salle.models';
import { API_BASE_URL } from './auth.service';

/** Salles et équipements côté gérant (API réservée au gérant : /api/gerant/...). */
@Injectable({ providedIn: 'root' })
export class SalleService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE_URL}/gerant`;

  /** Toutes les salles, actives ou non, de la plus récente à la plus ancienne. */
  listSalles(): Observable<Salle[]> {
    return this.http.get<Salle[]>(`${this.base}/salles`);
  }

  createSalle(request: CreateSalleRequest): Observable<Salle> {
    return this.http.post<Salle>(`${this.base}/salles`, request);
  }

  /** Catalogue des équipements, par ordre alphabétique. */
  listEquipements(): Observable<Equipement[]> {
    return this.http.get<Equipement[]>(`${this.base}/equipements`);
  }
}
