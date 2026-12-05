package calmaworkBE.controller;

import calmaworkBE.dto.DashboardResponse;
import calmaworkBE.service.interfaces.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Statistiques du tableau de bord du gérant (lecture seule). 403 pour tout autre rôle. */
@RestController
@RequestMapping("/api/gerant/dashboard")
@PreAuthorize("hasRole('GERANT')")
@RequiredArgsConstructor
public class GerantDashboardController {

    private final DashboardService dashboardService;

    /** @param periode 7J (défaut), 30J ou 3M */
    @GetMapping
    public DashboardResponse get(@RequestParam(defaultValue = "7J") String periode) {
        return dashboardService.getDashboard(periode);
    }
}
