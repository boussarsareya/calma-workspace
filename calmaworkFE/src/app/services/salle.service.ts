import { HttpClient, HttpEvent } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { CreateSalleRequest, Equipement, Salle, SallePhotoSelection, UpdateSalleRequest } from '../models/salle.models';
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

  /** US05 : modification (400 champs invalides, 404 salle introuvable, 409 nom déjà pris). */
  updateSalle(id: number, request: UpdateSalleRequest): Observable<Salle> {
    return this.http.put<Salle>(`${this.base}/salles/${id}`, request);
  }

  /** Remplace les fichiers et l'ordre de la galerie ; le serveur valide et persiste les images. */
  updatePhotos(id: number, selection: SallePhotoSelection): Observable<HttpEvent<Salle>> {
    const body = new FormData();
    body.append('selection', new Blob([JSON.stringify({ photos: selection.photos })], { type: 'application/json' }));
    selection.files.forEach((file) => body.append('files', file, file.name));
    return this.http.put<Salle>(`${this.base}/salles/${id}/photos`, body, {
      observe: 'events',
      reportProgress: true,
    });
  }

  /** US05 : activation / désactivation. Une salle désactivée n'est plus proposée à la réservation. */
  setActif(id: number, actif: boolean): Observable<Salle> {
    return this.http.patch<Salle>(`${this.base}/salles/${id}/status`, { actif });
  }

  /** US05 : suppression (204) ; 409 si des réservations sont liées à la salle. */
  deleteSalle(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/salles/${id}`);
  }

  /** Catalogue des équipements, par ordre alphabétique. */
  listEquipements(): Observable<Equipement[]> {
    return this.http.get<Equipement[]>(`${this.base}/equipements`);
  }
}
