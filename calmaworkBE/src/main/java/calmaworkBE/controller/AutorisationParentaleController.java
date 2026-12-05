package calmaworkBE.controller;

import calmaworkBE.dto.AutorisationParentaleResponse;
import calmaworkBE.dto.DecisionAutorisationRequest;
import calmaworkBE.service.interfaces.AutorisationParentaleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * US2 : endpoints publics d'autorisation parentale — pas d'authentification requise.
 * Le parent accède via un lien e-mail contenant un jeton UUID sécurisé.
 */
@RestController
@RequestMapping("/api/autorisations/public")
@RequiredArgsConstructor
public class AutorisationParentaleController {

    private final AutorisationParentaleService autorisationService;

    /**
     * Retourne les informations de la demande d'autorisation identifiée par le jeton.
     * 404 si le jeton est inconnu.
     */
    @GetMapping("/{token}")
    public AutorisationParentaleResponse get(@PathVariable String token) {
        return autorisationService.getParToken(token);
    }

    /**
     * Enregistre la décision parentale (APPROUVEE ou REFUSEE).
     * 404 si jeton inconnu, 410 si expiré, 409 si déjà traité.
     */
    @PatchMapping("/{token}/decision")
    public AutorisationParentaleResponse decision(
            @PathVariable String token,
            @Valid @RequestBody DecisionAutorisationRequest request) {
        return autorisationService.prendreDecision(token, request);
    }
}
