package calmaworkBE.dto;

/**
 * Profil parental : une réservation faite par un enfant dont le parent est l'utilisateur connecté,
 * avec l'état de la demande d'autorisation. {@code decisionPossible} est vrai tant que le parent peut répondre.
 */
public record ParentDemandeResponse(
        Long id,
        String enfantNom,
        String enfantPrenom,
        String enfantEmail,
        String salleNom,
        String date,
        String heureDebut,
        String heureFin,
        String typeReservation,
        String statut,
        String statutReservation,
        boolean decisionPossible,
        String dateDemande,
        String dateDecision,
        String dateExpiration,
        String commentaire) {
}
