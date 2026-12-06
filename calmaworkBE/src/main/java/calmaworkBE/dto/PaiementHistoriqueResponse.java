package calmaworkBE.dto;

import java.math.BigDecimal;

/** US17 : entrée de l'historique des paiements de l'agent (liste). */
public record PaiementHistoriqueResponse(
        Long paiementId,
        String referenceRecu,
        String datePaiement,
        String modePaiement,
        Long reservationId,
        String salleNom,
        String inscritNom,
        String inscritEmail,
        BigDecimal montant,
        String devise
) {}
