package calmaworkBE.service.interfaces;

import calmaworkBE.dto.LoginRequest;
import calmaworkBE.dto.LoginResponse;
import calmaworkBE.dto.UserSummary;
import calmaworkBE.security.AuthenticatedUser;

public interface AuthService {

    /**
     * @throws calmaworkBE.exception.InvalidCredentialsException email inconnu OU mot de passe incorrect
     *                                                           (même exception, même message)
     */
    LoginResponse login(LoginRequest request);

    /** Révoque le token de la requête courante : il est refusé jusqu'à son expiration. */
    void logout(AuthenticatedUser user);

    /** Utilisateur correspondant à un token valide. */
    UserSummary currentUser(AuthenticatedUser user);
}
