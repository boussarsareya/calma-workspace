package calmaworkBE.dto;

import java.math.BigDecimal;

public record PaiementResponse(
        Long id,
        Long reservationId,
        String salleNom,
        String inscritNom,
        BigDecimal montant,
        String modePaiement,
        String datePaiement,
        String referenceRecu
) {}
