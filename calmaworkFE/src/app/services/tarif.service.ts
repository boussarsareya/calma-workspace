import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Tarif, TarifRequest } from '../models/tarif.models';
import { TypeSalle } from '../models/salle.models';
import { API_BASE_URL } from './auth.service';

/** Tarification par type de salle (US14). Lecture : tout utilisateur connecté ; écriture : gérant. */
@Injectable({ providedIn: 'root' })
export class TarifService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE_URL}/tarifs`;

  /** Un tarif par type de salle (configure = false pour un type sans tarif). */
  list(): Observable<Tarif[]> {
    return this.http.get<Tarif[]>(this.base);
  }

  /** Crée (201) ou met à jour (200) les tarifs d'un type ; 400 si invalide. */
  save(typeSalle: TypeSalle, request: TarifRequest): Observable<Tarif> {
    return this.http.put<Tarif>(`${this.base}/${typeSalle}`, request);
  }
}
