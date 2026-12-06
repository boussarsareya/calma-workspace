export type Profil = 'ETUDIANT' | 'ELEVE_SECONDAIRE' | 'DEVELOPPEUR' | 'ENTREPRENEUR';

/** Rôle applicatif ; d'autres valeurs (GERANT, AGENT_SUIVI, AGENT_PAIEMENT) arriveront avec US03. */
export type Role = 'INSCRIT' | 'GERANT' | 'AGENT_SUIVI' | 'AGENT_PAIEMENT' | 'PARENT';

/** Libellés d'affichage des rôles. */
export const ROLE_LABELS: Record<Role, string> = {
  INSCRIT: 'Inscrit',
  GERANT: 'Gérant',
  AGENT_SUIVI: 'Agent de suivi',
  AGENT_PAIEMENT: 'Agent de paiement',
  PARENT: 'Parent',
};

export interface ProfilOption {
  value: Profil;
  label: string;
}

export const PROFIL_OPTIONS: readonly ProfilOption[] = [
  { value: 'ETUDIANT', label: 'Étudiant' },
  { value: 'ELEVE_SECONDAIRE', label: 'Élève du secondaire' },
  { value: 'DEVELOPPEUR', label: 'Développeur' },
  { value: 'ENTREPRENEUR', label: 'Entrepreneur' },
];

export interface RegisterRequest {
  nom: string;
  prenom: string;
  email: string;
  motDePasse: string;
  profil?: Profil;
  /** Obligatoire pour un élève du secondaire : le parent reçoit une invitation par e-mail. */
  emailParent?: string;
  /** « PARENT » pour créer un compte parent ; absent pour un inscrit. */
  role?: 'PARENT';
}

export interface UserResponse {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  profil: Profil;
  role: Role;
  dateCreation: string;
}

export interface FieldError {
  field: string;
  message: string;
}

/** Format d'erreur renvoyé par le backend (GlobalExceptionHandler). */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors: FieldError[];
}

export interface LoginRequest {
  email: string;
  motDePasse: string;
}

/** Informations minimales de l'utilisateur connecté (jamais de mot de passe). */
export interface UserSummary {
  id: number;
  nom: string;
  /** Absent des sessions ouvertes avant son ajout : utiliser `nom` à défaut. */
  prenom?: string;
  profil: Profil;
  role: Role;
  /** E-mail du parent lié (élève du secondaire) : plus de saisie à chaque réservation. */
  emailParent?: string | null;
}

export interface LoginResponse {
  token: string;
  tokenType: 'Bearer';
  /** Durée de validité du token, en secondes. */
  expiresIn: number;
  user: UserSummary;
}
