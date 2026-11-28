import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Role } from '../models/auth.models';
import { AuthService } from '../services/auth.service';

/**
 * Guard par rôle, réutilisable : les rôles autorisés se déclarent dans les data de la route.
 *
 *   { path: 'gerant/agents', component: X, canActivate: [roleGuard], data: { roles: ['GERANT'] } }
 *
 * Non connecté -> /login (avec retour à la page demandée) ; connecté sans le bon rôle -> /acces-refuse.
 * Ce contrôle améliore l'ergonomie : la sécurité réelle reste celle du serveur (401/403).
 */
export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.hasValidSession()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  const allowed = (route.data['roles'] as Role[] | undefined) ?? [];
  const role = auth.currentUser()?.role;
  return role !== undefined && allowed.includes(role) ? true : router.createUrlTree(['/acces-refuse']);
};
