package calmaworkBE.dto;

/**
 * US2 : ligne de l'historique (consultatif) des demandes d'autorisation parentale.
 * Ni jeton ni e-mail du parent : l'historique ne permet aucune action et n'expose pas de donnée sensible.
 */
public record AutorisationHistoriqueResponse(
        Long id,
        String enfantNom,
        String enfantPrenom,
        String salleNom,
        String date,
        String heureDebut,
        String heureFin,
        String dateDemande,
        String dateDecision,
        String dateExpiration,
        String statut,
        String statutReservation,
        String commentaire) {
}
