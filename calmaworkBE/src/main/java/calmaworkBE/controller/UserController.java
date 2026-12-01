package calmaworkBE.controller;

import calmaworkBE.dto.ChangePasswordRequest;
import calmaworkBE.dto.ProfilUpdateResponse;
import calmaworkBE.dto.UpdateProfilRequest;
import calmaworkBE.dto.UserResponse;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.service.interfaces.ProfilService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Profil de l'utilisateur connecté (extension 10), tous rôles confondus. L'utilisateur est toujours celui du token :
 * aucun identifiant dans l'URL, donc impossible de modifier le compte d'un autre. 401 sans token valide.
 */
@RestController
@RequestMapping("/api/users/me")
@RequiredArgsConstructor
public class UserController {

    private final ProfilService profilService;

    @GetMapping
    public UserResponse get(@AuthenticationPrincipal AuthenticatedUser user) {
        return profilService.getMonProfil(user);
    }

    /** 200 ; 400 champ invalide ou rôle envoyé ; 409 email déjà utilisé. Nouveau token si l'email change. */
    @PutMapping
    public ProfilUpdateResponse update(@AuthenticationPrincipal AuthenticatedUser user,
                                       @Valid @RequestBody UpdateProfilRequest request) {
        return profilService.updateMonProfil(user, request);
    }

    /** 204 ; 400 si le mot de passe actuel est incorrect ou si le nouveau est invalide. */
    @PatchMapping("/password")
    public ResponseEntity<Void> changePassword(@AuthenticationPrincipal AuthenticatedUser user,
                                               @Valid @RequestBody ChangePasswordRequest request) {
        profilService.changerMotDePasse(user, request);
        return ResponseEntity.noContent().build();
    }
}
