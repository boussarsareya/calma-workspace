package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record SubscriptionPlanResponse(
        Long id,
        String name,
        String description,
        BigDecimal monthlyPrice,
        String currency,
        BigDecimal includedHours,
        BigDecimal discountPercentage,
        List<TypeSalle> allowedRoomTypes,
        Integer maxReservations,
        String terms,
        boolean active,
        long subscriberCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
