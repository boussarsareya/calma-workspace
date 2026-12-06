package calmaworkBE.controller;

import calmaworkBE.dto.SubscriptionManagerStatsResponse;
import calmaworkBE.dto.SubscriptionPlanRequest;
import calmaworkBE.dto.SubscriptionPlanResponse;
import calmaworkBE.dto.UserSubscriptionResponse;
import calmaworkBE.entities.enums.StatutAbonnement;
import calmaworkBE.service.impl.SubscriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/gerant/abonnements")
@PreAuthorize("hasRole('GERANT')")
@RequiredArgsConstructor
public class GerantAbonnementController {
    private final SubscriptionService subscriptionService;

    @GetMapping("/plans")
    public List<SubscriptionPlanResponse> plans() {
        return subscriptionService.plansManager();
    }

    @PostMapping("/plans")
    @ResponseStatus(HttpStatus.CREATED)
    public SubscriptionPlanResponse creerPlan(@Valid @RequestBody SubscriptionPlanRequest request) {
        return subscriptionService.creerPlan(request);
    }

    @PutMapping("/plans/{id}")
    public SubscriptionPlanResponse modifierPlan(@PathVariable Long id,
                                                  @Valid @RequestBody SubscriptionPlanRequest request) {
        return subscriptionService.modifierPlan(id, request);
    }

    @DeleteMapping("/plans/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimerPlan(@PathVariable Long id) {
        subscriptionService.supprimerPlan(id);
    }

    @GetMapping("/abonnes")
    public List<UserSubscriptionResponse> abonnes() {
        return subscriptionService.abonnementsManager();
    }

    @GetMapping("/statistiques")
    public SubscriptionManagerStatsResponse statistiques(
            @RequestParam(required = false) java.time.LocalDate dateDebut,
            @RequestParam(required = false) java.time.LocalDate dateFin,
            @RequestParam(required = false) Long planId,
            @RequestParam(required = false) StatutAbonnement status) {
        return subscriptionService.statistiques(dateDebut, dateFin, planId, status);
    }
}
