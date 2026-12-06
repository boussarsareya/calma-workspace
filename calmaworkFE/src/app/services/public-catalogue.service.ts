import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Salle } from '../models/salle.models';
import { Tarif } from '../models/tarif.models';
import { API_BASE_URL } from './auth.service';

@Injectable({ providedIn: 'root' })
export class PublicCatalogueService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE_URL}/public`;

  listSalles(): Observable<Salle[]> {
    return this.http.get<Salle[]>(`${this.base}/salles`);
  }

  listTarifs(): Observable<Tarif[]> {
    return this.http.get<Tarif[]>(`${this.base}/tarifs`);
  }
}
