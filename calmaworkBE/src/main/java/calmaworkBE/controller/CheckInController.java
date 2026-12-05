package calmaworkBE.controller;

import calmaworkBE.dto.CheckInDashboardResponse;
import calmaworkBE.dto.CheckInScanRequest;
import calmaworkBE.dto.CheckInScanResponse;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.service.impl.CheckInService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/suivi/check-ins")
@PreAuthorize("hasRole('AGENT_SUIVI')")
@RequiredArgsConstructor
public class CheckInController {

    private final CheckInService checkInService;

    @GetMapping
    public CheckInDashboardResponse tableauDeBord(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long salleId,
            @RequestParam(required = false) String recherche) {
        return checkInService.tableauDeBord(date, salleId, recherche);
    }

    @PostMapping("/scan")
    public CheckInScanResponse verifierQr(@Valid @RequestBody CheckInScanRequest request) {
        return checkInService.verifierQr(request.token());
    }

    @PostMapping("/confirm")
    public CheckInScanResponse confirmerArrivee(
            @AuthenticationPrincipal AuthenticatedUser agent,
            @Valid @RequestBody CheckInScanRequest request) {
        return checkInService.confirmerArrivee(agent.email(), request.token());
    }
}
