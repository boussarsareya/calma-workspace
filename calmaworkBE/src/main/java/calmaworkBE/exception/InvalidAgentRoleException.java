package calmaworkBE.exception;

/** 400. Garde-fou du service : le gérant ne crée que des agents de suivi ou de paiement. */
public class InvalidAgentRoleException extends RuntimeException {

    public InvalidAgentRoleException() {
        super("Le rôle doit être AGENT_SUIVI ou AGENT_PAIEMENT");
    }
}
