package calmaworkBE.dto;

import calmaworkBE.entities.enums.Profil;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Null;
import jakarta.validation.constraints.Size;

/**
 * Corps de PUT /api/users/me (extension 10). Le profil est obligatoire pour un inscrit et interdit pour le gérant
 * et les agents (vérifié par le service). Le champ {@code role} n'existe que pour refuser explicitement (400)
 * toute tentative de changer son rôle par cette route.
 */
public record UpdateProfilRequest(
        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
        String nom,

        @NotBlank(message = "Le prénom est obligatoire")
        @Size(max = 100, message = "Le prénom ne doit pas dépasser 100 caractères")
        String prenom,

        @NotBlank(message = "L'email est obligatoire")
        @Email(message = "L'email n'est pas valide")
        @Size(max = 150, message = "L'email ne doit pas dépasser 150 caractères")
        String email,

        Profil profil,

        @Null(message = "Le rôle ne peut pas être modifié depuis le profil")
        Object role
) {
}
