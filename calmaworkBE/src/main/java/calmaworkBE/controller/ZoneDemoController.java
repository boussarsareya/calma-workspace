package calmaworkBE.controller;

import calmaworkBE.dto.ZoneResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints de DÉMONSTRATION du cloisonnement par rôle (US03). À remplacer par les vraies
 * fonctionnalités de suivi et de paiement : conserver les préfixes /api/suivi/** et /api/paiement/**
 * (règles dans SecurityConfig) et le @PreAuthorize.
 */
@RestController
public class ZoneDemoController {

    @GetMapping("/api/suivi/ping")
    @PreAuthorize("hasRole('AGENT_SUIVI')")
    public ZoneResponse suivi() {
        return new ZoneResponse("suivi", "Zone réservée aux agents de suivi");
    }

    @GetMapping("/api/paiement/ping")
    @PreAuthorize("hasRole('AGENT_PAIEMENT')")
    public ZoneResponse paiement() {
        return new ZoneResponse("paiement", "Zone réservée aux agents de paiement");
    }
}
