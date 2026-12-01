import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { UserResponse } from '../models/auth.models';
import { ChangePasswordRequest, ProfilUpdateResponse, UpdateProfilRequest } from '../models/profil.models';
import { API_BASE_URL, AuthService } from './auth.service';

/** Profil de l'utilisateur connecté (extension 10), tous rôles confondus. */
@Injectable({ providedIn: 'root' })
export class ProfilService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly base = `${API_BASE_URL}/users/me`;

  get(): Observable<UserResponse> {
    return this.http.get<UserResponse>(this.base);
  }

  /** 200 ; 400 champ invalide ; 409 email déjà utilisé. Met à jour la session locale (nouveau token si l'email change). */
  update(request: UpdateProfilRequest): Observable<ProfilUpdateResponse> {
    return this.http
      .put<ProfilUpdateResponse>(this.base, request)
      .pipe(tap((res) => this.auth.applyProfilUpdate(res.user, res.session)));
  }

  /** 204 ; 400 si le mot de passe actuel est incorrect ou le nouveau invalide. */
  changePassword(request: ChangePasswordRequest): Observable<void> {
    return this.http.patch<void>(`${this.base}/password`, request);
  }
}
