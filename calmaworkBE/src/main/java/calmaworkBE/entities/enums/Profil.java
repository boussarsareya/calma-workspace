package calmaworkBE.entities.enums;

/**
 * Profil choisi par le visiteur à l'inscription (statut professionnel / scolaire).
 * Il détermine les services proposés, mais ne donne aucun droit d'accès : cela relève du {@link Role}.
 */
public enum Profil {
    ETUDIANT,
    ELEVE_SECONDAIRE,
    DEVELOPPEUR,
    ENTREPRENEUR
}
