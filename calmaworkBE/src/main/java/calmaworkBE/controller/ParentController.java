package calmaworkBE.controller;

import calmaworkBE.dto.DecisionAutorisationRequest;
import calmaworkBE.dto.ParentDemandeResponse;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.service.interfaces.AutorisationParentaleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Profil parental : réservations des enfants et décisions, réservé au rôle PARENT. */
@RestController
@RequestMapping("/api/parent")
@PreAuthorize("hasRole('PARENT')")
@RequiredArgsConstructor
public class ParentController {

    private final AutorisationParentaleService autorisationService;

    /** Réservations faites par les enfants dont l'e-mail du parent est celui du compte connecté. */
    @GetMapping("/reservations")
    public List<ParentDemandeResponse> reservations(@AuthenticationPrincipal AuthenticatedUser user) {
        return autorisationService.demandesDuParent(user.email());
    }

    @PatchMapping("/autorisations/{id}/decision")
    public ParentDemandeResponse decision(@AuthenticationPrincipal AuthenticatedUser user,
                                          @PathVariable Long id,
                                          @Valid @RequestBody DecisionAutorisationRequest request) {
        return autorisationService.decisionDuParent(id, user.email(), request);
    }
}
