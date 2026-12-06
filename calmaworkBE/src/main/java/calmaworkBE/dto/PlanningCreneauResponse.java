package calmaworkBE.dto;

import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.TypeReservation;

/** US18 : un créneau réservé dans le planning du jour. */
public record PlanningCreneauResponse(
        Long reservationId,
        String heureDebut,
        String heureFin,
        TypeReservation typeReservation,
        int nombreParticipants,
        String inscritNom,
        String inscritEmail,
        String inscritProfil,
        StatutPaiement statutPaiement
) {}
