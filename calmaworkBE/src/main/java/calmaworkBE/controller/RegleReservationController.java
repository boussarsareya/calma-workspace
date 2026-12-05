package calmaworkBE.controller;

import calmaworkBE.dto.RegleReservationRequest;
import calmaworkBE.dto.RegleReservationResponse;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.service.interfaces.RegleReservationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Règles de réservation par type de salle (US06).
 * Lecture : tout utilisateur authentifié. Écriture : gérant uniquement (403 sinon), protégée aussi dans SecurityConfig.
 */
@RestController
@RequestMapping("/api/regles-reservation")
@RequiredArgsConstructor
public class RegleReservationController {

    private final RegleReservationService regleService;

    @GetMapping
    public List<RegleReservationResponse> list() {
        return regleService.listRegles();
    }

    @GetMapping("/{typeSalle}")
    public RegleReservationResponse get(@PathVariable TypeSalle typeSalle) {
        return regleService.getRegle(typeSalle);
    }

    /** Upsert : crée la règle du type si elle n'existe pas, la remplace sinon. 400 si invalide. */
    @PutMapping("/{typeSalle}")
    @PreAuthorize("hasRole('GERANT')")
    public RegleReservationResponse upsert(@PathVariable TypeSalle typeSalle,
                                           @Valid @RequestBody RegleReservationRequest request) {
        return regleService.upsertRegle(typeSalle, request);
    }
}
