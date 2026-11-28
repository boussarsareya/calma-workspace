package calmaworkBE.dto;

import calmaworkBE.entities.enums.Role;

import java.time.LocalDateTime;

/** Représentation d'un agent : aucun champ lié au mot de passe. */
public record AgentResponse(
        Long id,
        String nom,
        String prenom,
        String email,
        Role role,
        boolean actif,
        LocalDateTime dateCreation
) {
}
