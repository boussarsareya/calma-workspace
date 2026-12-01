export type UserRole =
  | 'ETUDIANT'
  | 'ELEVE_SECONDAIRE'
  | 'DEVELOPPEUR'
  | 'ENTREPRENEUR';

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface RegisterResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  message: string;
  createdAt: string;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string>;
}