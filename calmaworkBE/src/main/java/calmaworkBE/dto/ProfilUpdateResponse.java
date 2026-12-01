package calmaworkBE.dto;

/**
 * Réponse de PUT /api/users/me. Le JWT est lié à l'email : si l'email change, l'ancien token est révoqué et
 * {@code session} contient le nouveau token à utiliser (comme une connexion) ; sinon {@code session} est null.
 */
public record ProfilUpdateResponse(String message, UserResponse user, LoginResponse session) {
}
