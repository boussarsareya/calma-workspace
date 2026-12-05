package calmaworkBE.dto;

import jakarta.validation.constraints.NotBlank;

public record CheckInScanRequest(@NotBlank String token) {
}
