package calmaworkBE.service.interfaces;

import calmaworkBE.dto.AgentResponse;
import calmaworkBE.dto.CreateAgentRequest;

import java.util.List;

/** Gestion des comptes des agents de suivi et de paiement (réservée au gérant). */
public interface AgentService {

    /**
     * @throws calmaworkBE.exception.InvalidAgentRoleException si le rôle n'est pas un rôle d'agent
     * @throws calmaworkBE.exception.EmailAlreadyUsedException  si l'email est déjà pris
     */
    AgentResponse createAgent(CreateAgentRequest request);

    /** Agents de suivi et de paiement, du plus récent au plus ancien. */
    List<AgentResponse> listAgents();

    /**
     * Active ou désactive un agent. Ne concerne que les agents : le gérant et les inscrits sont introuvables ici.
     *
     * @throws calmaworkBE.exception.ResourceNotFoundException si l'id n'est pas celui d'un agent
     */
    AgentResponse setActif(Long id, boolean actif);
}
