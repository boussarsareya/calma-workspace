package calmaworkBE.service.interfaces;

import calmaworkBE.dto.RegisterRequest;
import calmaworkBE.dto.UserResponse;

public interface UserService {

    /**
     * Crée un compte avec le profil choisi et le rôle INSCRIT.
     *
     * @throws calmaworkBE.exception.EmailAlreadyUsedException si l'email est déjà pris
     */
    UserResponse register(RegisterRequest request);
}
