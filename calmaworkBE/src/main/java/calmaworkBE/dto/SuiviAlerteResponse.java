package calmaworkBE.dto;

/**
 * Alerte du jour pour l'agent de suivi, calculée à partir des réservations et des check-ins.
 * {@code severite} : HAUTE, MOYENNE ou INFO.
 */
public record SuiviAlerteResponse(
        String type,
        String severite,
        String titre,
        String message,
        Long reservationId,
        String salleNom,
        String inscritNom,
        String date,
        String heureDebut,
        String heureFin
) {
}
