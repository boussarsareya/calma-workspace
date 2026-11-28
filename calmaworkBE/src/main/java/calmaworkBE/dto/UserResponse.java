package calmaworkBE.dto;

import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;

import java.time.LocalDateTime;

/** Représentation publique d'un utilisateur : aucun champ lié au mot de passe. */
public record UserResponse(
        Long id,
        String nom,
        String prenom,
        String email,
        Profil profil,
        Role role,
        LocalDateTime dateCreation
) {
}
