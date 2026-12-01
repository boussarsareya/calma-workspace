package calmaworkBE.dto;

/**
 * Réponse 200 de POST /api/reservations/validate-slot (US13). Un créneau non valide renvoie 400 ou 409,
 * avec le même format d'erreur que la création : {@code valide} vaut donc toujours true ici.
 */
public record ValidationCreneauResponse(boolean valide, String message, int nombreParticipants) {
}
