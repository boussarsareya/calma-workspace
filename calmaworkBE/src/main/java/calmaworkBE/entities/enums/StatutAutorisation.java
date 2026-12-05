package calmaworkBE.entities.enums;

/** Cycle de vie d'une demande d'autorisation parentale. */
public enum StatutAutorisation {
    /** En attente de décision du parent. */
    EN_ATTENTE,
    /** Approuvée par le parent — réservation confirmée. */
    APPROUVEE,
    /** Refusée par le parent — réservation annulée. */
    REFUSEE,
    /** Lien expiré sans décision — réservation annulée. */
    EXPIREE,
    /** Parent a approuvé mais le créneau est devenu indisponible — réservation annulée. */
    CRENEAU_INDISPONIBLE,
    /** L'élève a annulé sa demande avant la décision du parent — le lien n'est plus utilisable. */
    ANNULEE
}
