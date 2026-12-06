package calmaworkBE.dto;

import calmaworkBE.entities.enums.ModePaiement;
import calmaworkBE.entities.enums.StatutPaiementAbonnement;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record SubscriptionPaymentResponse(
        Long id,
        Long subscriptionId,
        String planName,
        BigDecimal amount,
        String currency,
        String reference,
        StatutPaiementAbonnement status,
        ModePaiement method,
        LocalDateTime paymentDate,
        LocalDateTime createdAt,
        String inscritNom,
        String inscritEmail
) {
}
