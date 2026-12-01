package calmaworkBE.service.interfaces;

import calmaworkBE.dto.ChangePasswordRequest;
import calmaworkBE.dto.ProfilUpdateResponse;
import calmaworkBE.dto.UpdateProfilRequest;
import calmaworkBE.dto.UserResponse;
import calmaworkBE.security.AuthenticatedUser;

/** Profil de l'utilisateur connecté (extension 10) : chacun ne lit et ne modifie que son propre compte. */
public interface ProfilService {

    /** Informations du compte connecté (jamais le mot de passe). */
    UserResponse getMonProfil(AuthenticatedUser user);

    /**
     * Met à jour nom, prénom, email et — pour un inscrit uniquement — profil. Le rôle ne change jamais.
     *
     * @throws calmaworkBE.exception.EmailAlreadyUsedException  (409) si l'email appartient à un autre compte
     * @throws calmaworkBE.exception.BusinessValidationException (400) profil manquant (inscrit) ou fourni (gérant / agent)
     */
    ProfilUpdateResponse updateMonProfil(AuthenticatedUser user, UpdateProfilRequest request);

    /**
     * Change le mot de passe après vérification de l'actuel.
     *
     * @throws calmaworkBE.exception.BusinessValidationException (400) mot de passe actuel incorrect, ou nouveau identique
     */
    void changerMotDePasse(AuthenticatedUser user, ChangePasswordRequest request);
}
