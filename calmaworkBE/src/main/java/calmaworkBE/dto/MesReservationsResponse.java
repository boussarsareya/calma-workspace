package calmaworkBE.dto;

import java.util.List;

/**
 * Réponse de GET /api/reservations/me (US12).
 *
 * @param aVenir  fin dans le futur et non annulées, de la plus proche à la plus lointaine
 * @param passees fin atteinte ou annulées, de la plus récente à la plus ancienne
 */
public record MesReservationsResponse(List<ReservationResponse> aVenir, List<ReservationResponse> passees) {
}
