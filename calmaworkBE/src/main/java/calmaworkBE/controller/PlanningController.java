package calmaworkBE.controller;

import calmaworkBE.dto.SallePlanningResponse;
import calmaworkBE.service.interfaces.PlanningService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/**
 * US18 : planning du jour par salle.
 * Accessible par l'agent de suivi et le gérant ; refusé (403) pour tout autre rôle.
 */
@RestController
@RequestMapping("/api/planning")
@PreAuthorize("hasAnyRole('AGENT_SUIVI', 'GERANT')")
@RequiredArgsConstructor
public class PlanningController {

    private final PlanningService planningService;

    /**
     * Planning du jour regroupé par salle.
     * Le paramètre {@code date} (YYYY-MM-DD) est facultatif ; si absent, utilise la date du jour.
     */
    @GetMapping("/jour")
    public List<SallePlanningResponse> planningDuJour(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return planningService.planningDuJour(date != null ? date : LocalDate.now());
    }
}
