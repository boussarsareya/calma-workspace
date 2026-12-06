package calmaworkBE.dto;

import java.util.List;

public record CheckInDashboardResponse(
        String date,
        long reservationsPrevues,
        long arrivees,
        long enAttente,
        long absents,
        List<CheckInReservationResponse> reservations
) {
}
