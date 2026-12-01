package calmaworkBE.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Corps de PATCH /api/users/me/password. La confirmation du nouveau mot de passe est vérifiée par le frontend. */
public record ChangePasswordRequest(
        @NotBlank(message = "Le mot de passe actuel est obligatoire")
        String ancienMotDePasse,

        // 72 = limite de BCrypt (les octets au-delà sont ignorés)
        @NotBlank(message = "Le nouveau mot de passe est obligatoire")
        @Size(min = 8, max = 72, message = "Le nouveau mot de passe doit contenir entre 8 et 72 caractères")
        String nouveauMotDePasse
) {
}
