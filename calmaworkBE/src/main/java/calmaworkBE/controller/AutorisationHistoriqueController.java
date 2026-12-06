package calmaworkBE.controller;

import calmaworkBE.dto.AutorisationHistoriqueResponse;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.service.interfaces.AutorisationParentaleService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * US2 : historique des demandes d'autorisation parentale, en lecture seule.
 * Aucune action ici : seule la page publique du parent (/api/autorisations/public) enregistre une décision.
 */
@RestController
@RequiredArgsConstructor
public class AutorisationHistoriqueController {

    private final AutorisationParentaleService autorisationService;

    /** Demandes de l'élève connecté. */
    @GetMapping("/api/reservations/autorisations")
    @PreAuthorize("hasRole('INSCRIT')")
    public List<AutorisationHistoriqueResponse> mesDemandes(@AuthenticationPrincipal AuthenticatedUser user) {
        return autorisationService.historiqueEleve(user.email());
    }

    /** Toutes les demandes, pour consultation par le gérant. */
    @GetMapping("/api/gerant/autorisations")
    @PreAuthorize("hasRole('GERANT')")
    public List<AutorisationHistoriqueResponse> toutes() {
        return autorisationService.historiqueComplet();
    }
}
