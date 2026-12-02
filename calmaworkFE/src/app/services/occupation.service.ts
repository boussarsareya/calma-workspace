import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { OccupationActuelle } from '../models/occupation.models';
import { API_BASE_URL } from './auth.service';

@Injectable({ providedIn: 'root' })
export class OccupationService {
  private readonly http = inject(HttpClient);

  consulterOccupationActuelle(): Observable<OccupationActuelle> {
    return this.http.get<OccupationActuelle>(`${API_BASE_URL}/salles/occupation-actuelle`);
  }
}
