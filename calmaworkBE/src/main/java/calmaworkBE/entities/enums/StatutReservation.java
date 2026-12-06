package calmaworkBE.entities.enums;

/** Cycle de vie d'une réservation. Une réservation ANNULEE libère son créneau (elle n'est plus prise en compte). */
public enum StatutReservation {
    EN_ATTENTE_AUTORISATION,
    CONFIRMEE,
    ANNULEE,
    TERMINEE
}
