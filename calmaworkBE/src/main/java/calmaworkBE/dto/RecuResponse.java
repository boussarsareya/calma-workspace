package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeReservation;

import java.math.BigDecimal;

/** US17 : toutes les informations structurées d'un reçu de paiement. */
public record RecuResponse(
        Long paiementId,
        String referenceRecu,
        String datePaiement,
        String modePaiement,
        String agentNom,
        Long reservationId,
        String inscritNom,
        String inscritEmail,
        String inscritProfil,
        String salleNom,
        String salleTypeLibelle,
        String date,
        String heureDebut,
        String heureFin,
        TypeReservation typeReservation,
        int nombreParticipants,
        BigDecimal montant,
        String devise
) {}
