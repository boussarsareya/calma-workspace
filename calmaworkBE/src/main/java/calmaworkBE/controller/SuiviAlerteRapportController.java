package calmaworkBE.controller;

import calmaworkBE.dto.SuiviAlerteResponse;
import calmaworkBE.dto.SuiviRapportResponse;
import calmaworkBE.service.impl.SuiviAlerteRapportService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/** Alertes du jour et rapports de période, réservés à l'agent de suivi. */
@RestController
@RequestMapping("/api/suivi")
@PreAuthorize("hasRole('AGENT_SUIVI')")
@RequiredArgsConstructor
public class SuiviAlerteRapportController {

    private final SuiviAlerteRapportService service;

    @GetMapping("/alertes")
    public List<SuiviAlerteResponse> alertes() {
        return service.alertesDuJour();
    }

    /** Rapport sur la période (par défaut les 7 derniers jours, 92 jours maximum). */
    @GetMapping("/rapports")
    public SuiviRapportResponse rapport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate debut,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin) {
        return service.rapport(debut, fin);
    }
}
