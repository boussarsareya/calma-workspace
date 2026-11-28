package calmaworkBE.dto;

import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;

/** Informations minimales de l'utilisateur connecté. */
public record UserSummary(Long id, String nom, Profil profil, Role role) {
}
