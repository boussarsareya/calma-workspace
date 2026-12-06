package calmaworkBE.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Corps de PATCH /api/autorisations/public/{token}/decision. */
public record DecisionAutorisationRequest(
        @NotBlank(message = "La décision est obligatoire")
        @Pattern(regexp = "APPROUVEE|REFUSEE", message = "La décision doit être APPROUVEE ou REFUSEE")
        String decision,

        @Size(max = 500, message = "Le commentaire ne doit pas dépasser 500 caractères")
        String commentaire) {
}
