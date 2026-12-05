package calmaworkBE.dto;

import calmaworkBE.dto.validation.AgentRole;
import calmaworkBE.entities.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Corps de PUT /api/gerant/agents/{id} : informations d'un agent (le mot de passe et le statut ne changent pas ici).
 * Changer l'email oblige l'agent à se reconnecter (son token est lié à l'ancien email).
 */
public record UpdateAgentRequest(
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

        @NotNull(message = "Le rôle est obligatoire")
        @AgentRole
        Role role
) {
}
