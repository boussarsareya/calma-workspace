package calmaworkBE.dto;

/**
 * @param token     JWT à renvoyer dans {@code Authorization: Bearer <token>}
 * @param tokenType toujours "Bearer"
 * @param expiresIn durée de validité en secondes
 */
public record LoginResponse(String token, String tokenType, long expiresIn, UserSummary user) {
}
