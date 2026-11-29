import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { RechercheDisponibilite, SalleDetail } from '../models/salle-consultation.models';
import { Salle } from '../models/salle.models';
import { API_BASE_URL } from './auth.service';

/**
 * Consultation des salles par tout utilisateur connecté (/api/salles). Distinct de SalleService, réservé au gérant.
 */
@Injectable({ providedIn: 'root' })
export class SalleConsultationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE_URL}/salles`;

  /** US07 : salles actives, triées par nom (les salles désactivées sont masquées par le serveur). */
  listSalles(): Observable<Salle[]> {
    return this.http.get<Salle[]>(this.base);
  }

  /** US07 : détail d'une salle active avec les règles de son type ; 404 si inexistante ou désactivée. */
  getSalle(id: number): Observable<SalleDetail> {
    return this.http.get<SalleDetail>(`${this.base}/${id}`);
  }

  /** US08 : salles libres sur le créneau pour ce nombre de personnes (liste éventuellement vide ; 400 par champ). */
  rechercherDisponibles(criteres: RechercheDisponibilite): Observable<Salle[]> {
    const params = new HttpParams()
      .set('date', criteres.date)
      .set('heureDebut', criteres.heureDebut)
      .set('heureFin', criteres.heureFin)
      .set('nombrePersonnes', criteres.nombrePersonnes);
    return this.http.get<Salle[]>(`${this.base}/disponibles`, { params });
  }
}
