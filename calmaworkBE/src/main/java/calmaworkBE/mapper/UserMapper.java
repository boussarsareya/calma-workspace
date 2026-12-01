package calmaworkBE.mapper;

import calmaworkBE.dto.AgentResponse;
import calmaworkBE.dto.CreateAgentRequest;
import calmaworkBE.dto.RegisterRequest;
import calmaworkBE.dto.UserResponse;
import calmaworkBE.dto.UserSummary;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    /**
     * Construit l'entité à partir de la demande. Le mot de passe est déjà haché par l'appelant,
     * le rôle est toujours INSCRIT et l'email est normalisé.
     */
    public User toEntity(RegisterRequest request, String hashedPassword) {
        return User.builder()
                .nom(request.nom().trim())
                .prenom(request.prenom().trim())
                .email(normalizeEmail(request.email()))
                .motDePasse(hashedPassword)
                .profil(request.profil())
                .role(Role.INSCRIT)
                .build();
    }

    public UserResponse toResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getNom(),
                user.getPrenom(),
                user.getEmail(),
                user.getProfil(),
                user.getRole(),
                user.getDateCreation());
    }

    /** Agent créé par un gérant : pas de profil, actif dès la création. */
    public User toAgentEntity(CreateAgentRequest request, String hashedPassword) {
        return User.builder()
                .nom(request.nom().trim())
                .prenom(request.prenom().trim())
                .email(normalizeEmail(request.email()))
                .motDePasse(hashedPassword)
                .profil(null)
                .role(request.role())
                .actif(true)
                .build();
    }

    public AgentResponse toAgentResponse(User user) {
        return new AgentResponse(user.getId(), user.getNom(), user.getPrenom(), user.getEmail(),
                user.getRole(), user.isActif(), user.getDateCreation());
    }

    public UserSummary toSummary(User user) {
        return new UserSummary(user.getId(), user.getNom(), user.getPrenom(), user.getProfil(), user.getRole());
    }

    public static String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}
