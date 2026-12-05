package calmaworkBE.dto;

import java.math.BigDecimal;
import java.util.List;

public record SubscriptionManagerStatsResponse(
        long totalSubscribers,
        long activeSubscriptions,
        long expiredSubscriptions,
        long cancelledSubscriptions,
        long failedPayments,
        BigDecimal monthlyRevenue,
        List<PopularPlan> popularPlans
) {
    public record PopularPlan(Long planId, String name, long subscribers) {}
}
