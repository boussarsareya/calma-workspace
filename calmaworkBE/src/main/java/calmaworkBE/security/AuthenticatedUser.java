package calmaworkBE.security;

import calmaworkBE.entities.enums.Role;

import java.time.Instant;

/**
 * Principal placé dans le SecurityContext après validation du JWT.
 * Récupérable dans un contrôleur avec {@code @AuthenticationPrincipal AuthenticatedUser user}.
 */
public record AuthenticatedUser(String email, Role role, String jti, Instant expiresAt) {
}
