package calmaworkBE.entities.enums;

/**
 * Rôle applicatif (droits d'accès). Le nom de la valeur donne l'autorité Spring Security
 * correspondante : INSCRIT -> ROLE_INSCRIT, donc {@code @PreAuthorize("hasRole('GERANT')")}.
 * <p>
 * Persisté en VARCHAR (jamais en type ENUM natif MySQL) : ajouter une valeur ne demande
 * aucune migration de schéma.
 */
public enum Role {
    /** Utilisateur inscrit publiquement : seul rôle attribuable par POST /api/auth/register. */
    INSCRIT,
    /** Gérant : crée et gère les comptes des agents. Créé uniquement par le seeder. */
    GERANT,
    AGENT_SUIVI,
    AGENT_PAIEMENT,
    /** Parent d'un inscrit mineur : consulte et valide les demandes d'autorisation. */
    PARENT;

    /** Agent créé par un gérant (par opposition à un inscrit ou au gérant). */
    public boolean isAgent() {
        return this == AGENT_SUIVI || this == AGENT_PAIEMENT;
    }
}
