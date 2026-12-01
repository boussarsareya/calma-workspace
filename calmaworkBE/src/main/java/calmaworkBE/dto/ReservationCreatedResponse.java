package calmaworkBE.dto;

/** Réponse 201 de POST /api/reservations : message de confirmation prêt à afficher + détail de la réservation. */
public record ReservationCreatedResponse(String message, ReservationResponse reservation) {
}
