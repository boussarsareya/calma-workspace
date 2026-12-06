package calmaworkBE.dto;

import jakarta.validation.constraints.NotNull;

public record SubscriptionRequest(@NotNull Long planId) {
}
