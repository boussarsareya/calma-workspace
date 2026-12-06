package calmaworkBE.dto;

import java.math.BigDecimal;

/** US20 : réservation non annulée en attente de paiement, enrichie pour la relance. */
public record ReservationImpayeeResponse(
        Long id,
        String salleNom,
        String salleTypeLibelle,
        String date,
        String heureDebut,
        String heureFin,
        String inscritNom,
        String inscritPrenom,
        String inscritEmail,
        String inscritProfil,
        BigDecimal montantTotal,
        String devise
) {}
