package calmaworkBE.dto;

import calmaworkBE.dto.validation.AgentRole;
import calmaworkBE.entities.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Corps de POST /api/gerant/agents. Le gérant ne peut créer que des agents de suivi ou de paiement. */
public record CreateAgentRequest(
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

        /** Mot de passe temporaire communiqué à l'agent par le gérant. */
        @NotBlank(message = "Le mot de passe temporaire est obligatoire")
        @Size(min = 8, max = 72, message = "Le mot de passe doit contenir entre 8 et 72 caractères")
        String motDePasse,

        @NotNull(message = "Le rôle est obligatoire")
        @AgentRole
        Role role
) {
}
