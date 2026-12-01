package calmaworkBE.entities.enums;

/**
 * Type de réservation choisi par l'inscrit (US09). Une réservation individuelle compte toujours 1 participant ;
 * une réservation de groupe en compte au moins 2, dans la limite de la capacité de la salle.
 */
public enum TypeReservation {
    INDIVIDUELLE,
    GROUPE
}
