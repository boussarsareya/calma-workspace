import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { API_BASE_URL, AuthService } from '../services/auth.service';

/** Un 401 sur ces appels signifie « identifiants refusés », pas « session expirée ». */
const PUBLIC_ENDPOINTS = [`${API_BASE_URL}/auth/login`, `${API_BASE_URL}/auth/register`];

/**
 * - ajoute `Authorization: Bearer <token>` aux appels vers notre API uniquement (jamais vers un tiers) ;
 * - sur un 401 d'un endpoint protégé, termine la session locale et redirige vers la page de connexion ;
 * - sur un 403 (rôle insuffisant), redirige vers la page « accès refusé » : la session reste ouverte.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const isApiCall = req.url.startsWith(API_BASE_URL);

  const token = isApiCall ? auth.getToken() : null;
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && isApiCall && !PUBLIC_ENDPOINTS.includes(req.url)) {
        if (error.status === 401) {
          auth.expireSession();
        } else if (error.status === 403) {
          void router.navigate(['/acces-refuse']);
        }
      }
      return throwError(() => error);
    }),
  );
};
