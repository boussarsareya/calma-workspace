import { Role } from './auth.models';

/** Rôles qu'un gérant peut attribuer à un agent. */
export type AgentRole = Extract<Role, 'AGENT_SUIVI' | 'AGENT_PAIEMENT'>;

export interface AgentRoleOption {
  value: AgentRole;
  label: string;
}

export const AGENT_ROLE_OPTIONS: readonly AgentRoleOption[] = [
  { value: 'AGENT_SUIVI', label: 'Agent de suivi' },
  { value: 'AGENT_PAIEMENT', label: 'Agent de paiement' },
];

export interface Agent {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: AgentRole;
  actif: boolean;
  dateCreation: string;
}

export interface CreateAgentRequest {
  nom: string;
  prenom: string;
  email: string;
  /** Mot de passe temporaire communiqué à l'agent. */
  motDePasse: string;
  role: AgentRole;
}

/** Corps de PUT /gerant/agents/{id} : le mot de passe et le statut ne se modifient pas ici. */
export type UpdateAgentRequest = Omit<CreateAgentRequest, 'motDePasse'>;
