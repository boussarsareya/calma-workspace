package calmaworkBE.dto;

import calmaworkBE.entities.enums.Profil;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Corps de POST /api/auth/register.
 * <p>
 * Le rôle est toujours INSCRIT, fixé côté serveur. Le champ {@code role} est accepté dans le JSON
 * uniquement pour pouvoir le refuser explicitement (400) s'il vaut autre chose qu'INSCRIT :
 * un client ne peut jamais obtenir un rôle interne par l'inscription publique.
 */
public record RegisterRequest(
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

        // 72 = limite de BCrypt (les octets au-delà sont ignorés)
        @NotBlank(message = "Le mot de passe est obligatoire")
        @Size(min = 8, max = 72, message = "Le mot de passe doit contenir entre 8 et 72 caractères")
        String motDePasse,

        // Obligatoire pour un inscrit (vérifié par le service) ; absent pour un compte parent
        Profil profil,

        // Obligatoire pour un élève du secondaire (vérifié par le service) : un lien d'invitation est envoyé au parent
        @Email(message = "L'e-mail du parent n'est pas valide")
        @Size(max = 150, message = "L'e-mail du parent ne doit pas dépasser 150 caractères")
        String emailParent,

        // Absent, "INSCRIT" ou "PARENT" : accepté. Toute autre valeur : refusée.
        @Pattern(regexp = "INSCRIT|PARENT", message = "Le rôle ne peut pas être choisi à l'inscription")
        String role
) {
}
