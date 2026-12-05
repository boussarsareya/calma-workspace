package calmaworkBE.dto;

import calmaworkBE.entities.enums.ModePaiement;
import jakarta.validation.constraints.NotNull;

public record SubscriptionPaymentConfirmRequest(@NotNull ModePaiement method) {
}
