package calmaworkBE.dto;

import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.entities.enums.TypeReservation;

import java.time.LocalDateTime;

public record CheckInScanResponse(
        boolean peutConfirmer,
        String message,
        Long reservationId,
        String inscritNom,
        Long salleId,
        String salleNom,
        String date,
        String heureDebut,
        String heureFin,
        TypeReservation typeReservation,
        int nombreParticipants,
        StatutReservation statutReservation,
        String statutPresence,
        LocalDateTime heureArrivee,
        String agentNom
) {
}
