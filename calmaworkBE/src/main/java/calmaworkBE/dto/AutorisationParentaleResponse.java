package calmaworkBE.dto;

/**
 * Réponse de GET/PATCH /api/autorisations/public/{token} — infos de la demande d'autorisation
 * exposées au parent sans compte ni authentification.
 */
public record AutorisationParentaleResponse(
        String token,
        String statut,
        boolean estExpiree,
        String enfantNom,
        String enfantPrenom,
        String enfantEmail,
        String salleNom,
        String date,
        String heureDebut,
        String heureFin,
        String typeReservation,
        String emailParent,
        String tokenExpiration,
        String dateDecision,
        String commentaire) {
}
