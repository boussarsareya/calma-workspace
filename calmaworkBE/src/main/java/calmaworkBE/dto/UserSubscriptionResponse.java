package calmaworkBE.dto;

import calmaworkBE.entities.enums.StatutAbonnement;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record UserSubscriptionResponse(
        Long id,
        Long planId,
        String planName,
        BigDecimal monthlyPrice,
        String currency,
        BigDecimal includedHours,
        BigDecimal discountPercentage,
        String allowedRoomTypes,
        Integer maxReservations,
        String terms,
        StatutAbonnement status,
        LocalDateTime startDate,
        LocalDateTime currentPeriodStart,
        LocalDateTime currentPeriodEnd,
        boolean cancelAtPeriodEnd,
        BigDecimal usedIncludedHours,
        List<SubscriptionPaymentResponse> payments
) {
}
