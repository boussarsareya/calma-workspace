package calmaworkBE.dto;

import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;

/** Informations minimales de l'utilisateur connecté (le prénom sert à l'accueil personnalisé). */
public record UserSummary(Long id, String nom, String prenom, Profil profil, Role role, String emailParent) {
    public UserSummary(Long id, String nom, String prenom, Profil profil, Role role) {
        this(id, nom, prenom, profil, role, null);
    }
}
