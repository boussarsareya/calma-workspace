package calmaworkBE.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Corps de POST /api/auth/parent/activation : le parent choisit son mot de passe via le lien reçu par e-mail. */
public record ParentActivationRequest(
        @NotBlank(message = "Le jeton est obligatoire") String token,
        @NotBlank(message = "Le nom est obligatoire") @Size(max = 100) String nom,
        @NotBlank(message = "Le prénom est obligatoire") @Size(max = 100) String prenom,
        @NotBlank(message = "Le mot de passe est obligatoire")
        @Size(min = 8, max = 72, message = "Le mot de passe doit contenir entre 8 et 72 caractères")
        String motDePasse
) {
}
