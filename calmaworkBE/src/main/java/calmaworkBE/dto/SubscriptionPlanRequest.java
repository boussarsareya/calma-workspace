package calmaworkBE.dto;

import calmaworkBE.entities.enums.TypeSalle;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record SubscriptionPlanRequest(
        @NotBlank @Size(max = 100) String name,
        @NotBlank @Size(max = 1000) String description,
        @NotNull @DecimalMin("0.001") @Digits(integer = 7, fraction = 3) BigDecimal monthlyPrice,
        @NotBlank @Size(min = 3, max = 3) String currency,
        @DecimalMin("0") @Digits(integer = 4, fraction = 2) BigDecimal includedHours,
        @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal discountPercentage,
        @NotEmpty List<@NotNull TypeSalle> allowedRoomTypes,
        @Positive Integer maxReservations,
        @NotBlank @Size(max = 4000) String terms,
        @NotNull Boolean active
) {
}
