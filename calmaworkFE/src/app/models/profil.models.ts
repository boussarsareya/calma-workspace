import { LoginResponse, Profil, UserResponse } from './auth.models';

/** Corps de PUT /api/users/me. Le profil n'est envoyé que pour un inscrit ; le rôle n'est jamais modifiable. */
export interface UpdateProfilRequest {
  nom: string;
  prenom: string;
  email: string;
  profil: Profil | null;
}

/**
 * Réponse de PUT /api/users/me. Le token est lié à l'email : si l'email a changé, `session` contient
 * le nouveau token (l'ancien est révoqué) ; sinon `session` est null.
 */
export interface ProfilUpdateResponse {
  message: string;
  user: UserResponse;
  session: LoginResponse | null;
}

export interface ChangePasswordRequest {
  ancienMotDePasse: string;
  nouveauMotDePasse: string;
}
