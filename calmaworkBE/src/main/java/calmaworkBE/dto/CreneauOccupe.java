package calmaworkBE.dto;

import java.time.LocalDateTime;

/**
 * Créneau déjà réservé d'une salle (US08), lu par projection JPQL : seuls l'identifiant de la salle et les bornes
 * sont chargés, sans hydrater les entités Reservation et Salle. Usage interne, non exposé par l'API.
 */
public record CreneauOccupe(Long salleId, LocalDateTime debut, LocalDateTime fin) {
}
