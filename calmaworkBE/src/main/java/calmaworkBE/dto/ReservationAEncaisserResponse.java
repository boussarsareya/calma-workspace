package calmaworkBE.dto;

import java.math.BigDecimal;

public record ReservationAEncaisserResponse(
        Long id,
        String salleNom,
        String salleTypeLibelle,
        String date,
        String heureDebut,
        String heureFin,
        String inscritNom,
        String inscritEmail,
        BigDecimal montantTotal,
        String devise
) {}
